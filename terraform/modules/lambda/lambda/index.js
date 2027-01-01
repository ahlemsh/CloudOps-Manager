/**
 * CloudOps Manager - Report Generation Lambda
 * Generates PDF reports from monitoring data
 */

const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');

const s3Client = new S3Client({ region: process.env.AWS_REGION || 'us-east-1' });

exports.handler = async (event) => {
    console.log('Report generation triggered:', JSON.stringify(event));
    
    try {
        // Parse request body
        const body = event.body ? JSON.parse(event.body) : event;
        const projectId = body.projectId || 'all';
        const reportType = body.reportType || 'summary';
        
        // Generate report content (simplified for demo)
        const report = generateReport(projectId, reportType);
        
        // Upload to S3
        const fileName = `report-${projectId}-${Date.now()}.json`;
        const command = new PutObjectCommand({
            Bucket: process.env.REPORTS_BUCKET,
            Key: fileName,
            Body: JSON.stringify(report, null, 2),
            ContentType: 'application/json'
        });
        
        await s3Client.send(command);
        
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                message: 'Report generated successfully',
                fileName: fileName,
                reportUrl: `https://${process.env.REPORTS_BUCKET}.s3.amazonaws.com/${fileName}`
            })
        };
        
    } catch (error) {
        console.error('Error generating report:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({
                error: 'Failed to generate report',
                message: error.message
            })
        };
    }
};

function generateReport(projectId, reportType) {
    const timestamp = new Date().toISOString();
    
    return {
        reportId: `RPT-${Date.now()}`,
        projectId: projectId,
        reportType: reportType,
        generatedAt: timestamp,
        summary: {
            totalServers: 5,
            runningServers: 4,
            stoppedServers: 1,
            avgCpu: 45.3,
            avgMemory: 62.1,
            alerts: 2
        },
        servers: [
            {
                name: 'web-prod-01',
                status: 'running',
                cpu: 65.5,
                memory: 72.3,
                uptime: '15d 7h'
            },
            {
                name: 'api-prod-01',
                status: 'running',
                cpu: 45.2,
                memory: 58.1,
                uptime: '30d 12h'
            },
            {
                name: 'db-prod-01',
                status: 'running',
                cpu: 25.1,
                memory: 45.7,
                uptime: '90d 5h'
            }
        ],
        metrics: {
            requestsPerSecond: 1250,
            errorRate: 0.05,
            latencyP95: 125
        }
    };
}
