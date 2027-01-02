/**
 * CloudOps Manager - Report Generation Lambda
 * Generates reports by calling CloudOps Manager Backend API
 * Backend API is in VPC and has access to RDS PostgreSQL
 */

const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const https = require('https');
const http = require('http');

const s3Client = new S3Client({ region: process.env.AWS_REGION || 'us-east-1' });

exports.handler = async (event) => {
    console.log('Report generation triggered:', JSON.stringify(event));
    
    try {
        // Parse request body
        const body = event.body ? JSON.parse(event.body) : event;
        const projectId = body.projectId || 'all';
        const reportType = body.reportType || 'summary';
        const returnContent = body.returnContent !== false;
        
        // Generate report from Backend API (which has RDS access)
        const report = await generateReportFromBackendAPI(projectId, reportType);
        
        // Upload to S3
        const fileName = `report-${projectId}-${Date.now()}.json`;
        const command = new PutObjectCommand({
            Bucket: process.env.REPORTS_BUCKET,
            Key: fileName,
            Body: JSON.stringify(report, null, 2),
            ContentType: 'application/json'
        });
        
        await s3Client.send(command);
        console.log(`Report saved to S3: ${fileName}`);
        
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                message: 'Report generated successfully from CloudOps Manager API',
                fileName: fileName,
                s3Key: fileName,
                reportUrl: `https://${process.env.REPORTS_BUCKET}.s3.amazonaws.com/${fileName}`,
                dataSource: 'CloudOps Manager Backend API → RDS PostgreSQL',
                report: returnContent ? report : undefined
            })
        };
        
    } catch (error) {
        console.error('Error generating report:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                error: 'Failed to generate report',
                message: error.message,
                stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
            })
        };
    }
};

/**
 * Fetch data from Backend API endpoints with API Key authentication
 */
async function fetchFromBackend(path) {
    const backendUrl = process.env.BACKEND_URL || 'http://cloudops-dev-alb-1032674590.us-east-1.elb.amazonaws.com/api/v1';
    const apiKey = process.env.LAMBDA_API_KEY;
    
    if (!apiKey) {
        throw new Error('LAMBDA_API_KEY environment variable is not set');
    }
    
    const url = `${backendUrl}${path}`;
    
    console.log(`Fetching: ${url}`);
    
    return new Promise((resolve, reject) => {
        const protocol = url.startsWith('https') ? https : http;
        
        const options = {
            timeout: 10000,
            headers: {
                'X-API-Key': apiKey
            }
        };
        
        protocol.get(url, options, (res) => {
            let data = '';
            
            res.on('data', (chunk) => {
                data += chunk;
            });
            
            res.on('end', () => {
                if (res.statusCode === 200) {
                    try {
                        resolve(JSON.parse(data));
                    } catch (e) {
                        reject(new Error(`Failed to parse JSON: ${e.message}`));
                    }
                } else {
                    reject(new Error(`API returned status ${res.statusCode}: ${data}`));
                }
            });
        }).on('error', (err) => {
            reject(err);
        }).on('timeout', () => {
            reject(new Error('Request timeout'));
        });
    });
}

async function generateReportFromBackendAPI(projectId, reportType) {
    const timestamp = new Date().toISOString();
    
    try {
        // Fetch servers data from Backend API (public endpoint for Lambda)
        console.log('Fetching servers from Backend API...');
        const serversData = await fetchFromBackend('/servers/report-data');
        
        // Backend returns: { success: true, data: { data: [...], meta: {...} } }
        const servers = serversData.data?.data || serversData.data || serversData;
        
        console.log(`Fetched ${servers.length} servers`);
        
        // Count servers by status
        const serversByStatus = {};
        servers.forEach(server => {
            const status = (server.status || 'unknown').toLowerCase();
            serversByStatus[status] = (serversByStatus[status] || 0) + 1;
        });
        
        // Get latest metrics for servers
        const serversWithMetrics = [];
        let totalCpu = 0;
        let totalRam = 0;
        let totalDisk = 0;
        let metricsCount = 0;
        
        for (const server of servers.slice(0, 20)) { // Limit to 20 servers
            try {
                const metrics = await fetchFromBackend(`/servers/${server.id}/metrics?limit=1`);
                const latestMetric = (metrics.data || metrics)[0];
                
                if (latestMetric) {
                    totalCpu += parseFloat(latestMetric.cpu_percent || 0);
                    totalRam += parseFloat(latestMetric.ram_percent || 0);
                    totalDisk += parseFloat(latestMetric.disk_percent || 0);
                    metricsCount++;
                }
                
                // Calculate uptime
                const createdAt = new Date(server.created_at);
                const now = new Date();
                const uptimeMs = now - createdAt;
                const days = Math.floor(uptimeMs / (1000 * 60 * 60 * 24));
                const hours = Math.floor((uptimeMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                
                serversWithMetrics.push({
                    name: server.name,
                    status: (server.status || 'unknown').toLowerCase(),
                    provider: server.provider,
                    region: server.region,
                    cpu: latestMetric ? parseFloat(latestMetric.cpu_percent).toFixed(1) : 'N/A',
                    memory: latestMetric ? parseFloat(latestMetric.ram_percent).toFixed(1) : 'N/A',
                    disk: latestMetric ? parseFloat(latestMetric.disk_percent).toFixed(1) : 'N/A',
                    uptime: `${days}d ${hours}h`,
                    lastMetricAt: latestMetric ? latestMetric.recorded_at : null
                });
            } catch (err) {
                console.error(`Failed to fetch metrics for server ${server.id}:`, err.message);
                
                // Add server without metrics
                const createdAt = new Date(server.created_at);
                const now = new Date();
                const uptimeMs = now - createdAt;
                const days = Math.floor(uptimeMs / (1000 * 60 * 60 * 24));
                const hours = Math.floor((uptimeMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                
                serversWithMetrics.push({
                    name: server.name,
                    status: (server.status || 'unknown').toLowerCase(),
                    provider: server.provider,
                    region: server.region,
                    cpu: 'N/A',
                    memory: 'N/A',
                    disk: 'N/A',
                    uptime: `${days}d ${hours}h`,
                    lastMetricAt: null
                });
            }
        }
        
        const avgCpu = metricsCount > 0 ? (totalCpu / metricsCount).toFixed(1) : 0;
        const avgMemory = metricsCount > 0 ? (totalRam / metricsCount).toFixed(1) : 0;
        const avgDisk = metricsCount > 0 ? (totalDisk / metricsCount).toFixed(1) : 0;
        
        // Fetch alerts count
        let activeAlerts = 0;
        try {
            console.log('Fetching alerts from Backend API...');
            const alertsData = await fetchFromBackend('/alerts/report-data');
            const alertsArray = alertsData.data?.data || alertsData.data || alertsData;
            activeAlerts = Array.isArray(alertsArray) ? alertsArray.length : 0;
        } catch (err) {
            console.error('Failed to fetch alerts:', err.message);
        }
        
        // Fetch projects count
        let activeProjects = 0;
        try {
            console.log('Fetching projects from Backend API...');
            const projectsData = await fetchFromBackend('/projects/report-data');
            const projectsArray = projectsData.data?.data || projectsData.data || projectsData;
            activeProjects = Array.isArray(projectsArray) ? projectsArray.length : 0;
        } catch (err) {
            console.error('Failed to fetch projects:', err.message);
        }
        
        return {
            reportId: `RPT-${Date.now()}`,
            projectId: projectId,
            reportType: reportType,
            generatedAt: timestamp,
            dataSource: 'CloudOps Manager Backend API → RDS PostgreSQL',
            summary: {
                totalServers: servers.length,
                runningServers: serversByStatus['running'] || 0,
                stoppedServers: serversByStatus['stopped'] || 0,
                provisioningServers: serversByStatus['provisioning'] || 0,
                maintenanceServers: serversByStatus['maintenance'] || 0,
                avgCpu: parseFloat(avgCpu),
                avgMemory: parseFloat(avgMemory),
                avgDisk: parseFloat(avgDisk),
                activeAlerts: activeAlerts,
                activeProjects: activeProjects
            },
            servers: serversWithMetrics,
            metrics: {
                serversWithMetrics: metricsCount,
                serversWithoutMetrics: servers.length - metricsCount
            }
        };
    } catch (error) {
        console.error('Error fetching from Backend API:', error);
        throw error;
    }
}
