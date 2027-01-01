import { Injectable, Logger } from '@nestjs/common';
import {
  CloudWatchClient,
  GetMetricStatisticsCommand,
  GetMetricStatisticsCommandInput,
} from '@aws-sdk/client-cloudwatch';
import { ConfigService } from '@nestjs/config';

export interface CloudWatchMetrics {
  cpu_percent: number;
  ram_percent?: number; // RAM is not available by default in CloudWatch
  disk_percent?: number;
  network_in_kbps: number;
  network_out_kbps: number;
}

@Injectable()
export class AwsCloudWatchService {
  private readonly logger = new Logger(AwsCloudWatchService.name);
  private readonly cloudWatchClient: CloudWatchClient;

  constructor(private readonly configService: ConfigService) {
    const awsRegion = this.configService.get<string>('AWS_REGION', 'us-east-1');

    // No explicit credentials — the SDK resolves them automatically via the
    // standard credential chain: env vars → ECS task role → EC2 instance role.
    // On ECS the LabRole attached to the task is used transparently.
    this.cloudWatchClient = new CloudWatchClient({ region: awsRegion });

    this.logger.log(`CloudWatch client initialized for region: ${awsRegion}`);
  }

  async getMetrics(instanceId: string, region?: string): Promise<CloudWatchMetrics | null> {
    try {
      const endTime = new Date();
      const startTime = new Date(endTime.getTime() - 5 * 60 * 1000); // Last 5 minutes

      const [cpuData, networkInData, networkOutData] = await Promise.all([
        this.getMetricStatistics({
          Namespace: 'AWS/EC2',
          MetricName: 'CPUUtilization',
          Dimensions: [{ Name: 'InstanceId', Value: instanceId }],
          StartTime: startTime,
          EndTime: endTime,
          Period: 300,
          Statistics: ['Average'],
        }),
        this.getMetricStatistics({
          Namespace: 'AWS/EC2',
          MetricName: 'NetworkIn',
          Dimensions: [{ Name: 'InstanceId', Value: instanceId }],
          StartTime: startTime,
          EndTime: endTime,
          Period: 300,
          Statistics: ['Average'],
        }),
        this.getMetricStatistics({
          Namespace: 'AWS/EC2',
          MetricName: 'NetworkOut',
          Dimensions: [{ Name: 'InstanceId', Value: instanceId }],
          StartTime: startTime,
          EndTime: endTime,
          Period: 300,
          Statistics: ['Average'],
        }),
      ]);

      const cpu = cpuData?.[0]?.Average ?? 0;
      const networkIn = networkInData?.[0]?.Average ?? 0;
      const networkOut = networkOutData?.[0]?.Average ?? 0;

      // AWS returns bytes — convert to kbps
      const networkInKbps = (networkIn * 8) / 1024 / 300;
      const networkOutKbps = (networkOut * 8) / 1024 / 300;

      this.logger.debug(
        `CloudWatch metrics for ${instanceId}: CPU=${cpu.toFixed(2)}%, NetIn=${networkInKbps.toFixed(2)}kbps, NetOut=${networkOutKbps.toFixed(2)}kbps`,
      );

      return {
        cpu_percent: cpu,
        network_in_kbps: networkInKbps,
        network_out_kbps: networkOutKbps,
      };
    } catch (error) {
      this.logger.error(
        `Failed to fetch CloudWatch metrics for instance ${instanceId}: ${(error as Error).message}`,
      );
      return null;
    }
  }

  private async getMetricStatistics(
    params: GetMetricStatisticsCommandInput,
  ): Promise<any[] | null> {
    try {
      const command = new GetMetricStatisticsCommand(params);
      const response = await this.cloudWatchClient.send(command);
      return response.Datapoints || [];
    } catch (error) {
      this.logger.error(`GetMetricStatistics failed: ${(error as Error).message}`);
      return null;
    }
  }

  isEnabled(): boolean {
    return true;
  }
}
