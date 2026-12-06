import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../prisma/prisma.service';
import { AlertsService } from '../alerts/alerts.service';
import { AwsCloudWatchService } from './aws-cloudwatch.service';
import {
  MetricSnapshot,
  generateNextMetric,
  generateInitialMetric,
} from './metrics.generator';
import { ServerStatus } from '@prisma/client';

@Injectable()
export class MetricsSimulator {
  private readonly logger = new Logger(MetricsSimulator.name);
  private readonly lastSnapshots = new Map<string, MetricSnapshot>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly alertsService: AlertsService,
    private readonly awsCloudWatch: AwsCloudWatchService,
  ) {}

  @Cron(CronExpression.EVERY_30_SECONDS)
  async tick(): Promise<void> {
    this.logger.debug('Metrics simulation tick started');

    const servers = await this.prisma.server.findMany({
      where: { status: ServerStatus.RUNNING },
      select: { id: true, name: true },
    });

    if (servers.length === 0) {
      this.logger.debug('No RUNNING servers found, skipping tick');
      return;
    }

    await Promise.all(servers.map((server) => this.processServer(server.id, server.name)));

    this.logger.debug(`Tick completed for ${servers.length} server(s)`);
  }

  private async processServer(serverId: string, serverName: string): Promise<void> {
    try {
      // Get server details to check if it has CloudWatch configuration
      const server = await this.prisma.server.findUnique({
        where: { id: serverId },
        select: { cloud_instance_id: true, cloud_region: true, provider: true },
      });

      let metrics: MetricSnapshot;

      // Try to fetch real metrics from AWS CloudWatch if configured
      if (
        server?.provider === 'AWS' &&
        server.cloud_instance_id &&
        this.awsCloudWatch.isEnabled()
      ) {
        this.logger.debug(`Fetching CloudWatch metrics for ${serverName} (${server.cloud_instance_id})`);
        
        const cloudMetrics = await this.awsCloudWatch.getMetrics(
          server.cloud_instance_id,
          server.cloud_region || undefined,
        );

        if (cloudMetrics) {
          // Use real CloudWatch data
          const previous = await this.getOrInitSnapshot(serverId);
          metrics = {
            cpu_percent: cloudMetrics.cpu_percent,
            ram_percent: cloudMetrics.ram_percent ?? previous.ram_percent, // Fallback to previous/simulated
            disk_percent: cloudMetrics.disk_percent ?? previous.disk_percent,
            network_in_kbps: cloudMetrics.network_in_kbps,
            network_out_kbps: cloudMetrics.network_out_kbps,
          };
          this.logger.debug(`Using real CloudWatch metrics for ${serverName}`);
        } else {
          // CloudWatch fetch failed, fall back to simulation
          this.logger.debug(`CloudWatch fetch failed for ${serverName}, using simulation`);
          const previous = await this.getOrInitSnapshot(serverId);
          metrics = generateNextMetric(previous);
        }
      } else {
        // No CloudWatch config, use simulation
        const previous = await this.getOrInitSnapshot(serverId);
        metrics = generateNextMetric(previous);
      }

      const saved = await this.prisma.metric.create({
        data: {
          server_id: serverId,
          cpu_percent: metrics.cpu_percent,
          ram_percent: metrics.ram_percent,
          disk_percent: metrics.disk_percent,
          network_in_kbps: metrics.network_in_kbps,
          network_out_kbps: metrics.network_out_kbps,
        },
      });

      this.lastSnapshots.set(serverId, metrics);

      await this.alertsService.evaluate({
        server_id: serverId,
        cpu_percent: saved.cpu_percent,
        ram_percent: saved.ram_percent,
        disk_percent: saved.disk_percent,
        network_in_kbps: saved.network_in_kbps,
        network_out_kbps: saved.network_out_kbps,
      });
    } catch (err) {
      this.logger.error(
        `Failed to process server ${serverName} (${serverId}): ${(err as Error).message}`,
      );
    }
  }

  private async getOrInitSnapshot(serverId: string): Promise<MetricSnapshot> {
    const cached = this.lastSnapshots.get(serverId);
    if (cached) return cached;

    const last = await this.prisma.metric.findFirst({
      where: { server_id: serverId },
      orderBy: { recorded_at: 'desc' },
    });

    if (last) {
      const snapshot: MetricSnapshot = {
        cpu_percent: last.cpu_percent,
        ram_percent: last.ram_percent,
        disk_percent: last.disk_percent,
        network_in_kbps: last.network_in_kbps,
        network_out_kbps: last.network_out_kbps,
      };
      this.lastSnapshots.set(serverId, snapshot);
      return snapshot;
    }

    const initial = generateInitialMetric();
    this.lastSnapshots.set(serverId, initial);
    return initial;
  }
}
