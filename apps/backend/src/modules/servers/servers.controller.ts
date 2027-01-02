import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  UnauthorizedException,
  Headers,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiHeader,
} from '@nestjs/swagger';
import { RoleName } from '@prisma/client';
import { ServersService } from './servers.service';
import { CreateServerDto } from './dto/create-server.dto';
import { UpdateServerDto } from './dto/update-server.dto';
import { QueryServersDto } from './dto/query-servers.dto';
import { Roles } from '../../common/decorators/roles.decorator';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Servers')
@ApiBearerAuth('access-token')
@Controller('servers')
export class ServersController {
  constructor(private readonly serversService: ServersService) {}

  /**
   * Secured endpoint for Lambda report generation
   * Requires X-API-Key header for authentication
   */
  @Get('report-data')
  @Public()
  @ApiOperation({ summary: 'Get servers data for Lambda report generation (requires API Key)' })
  @ApiHeader({ name: 'X-API-Key', required: true, description: 'API Key for Lambda authentication' })
  @ApiResponse({ status: 200, description: 'Servers data for reporting' })
  @ApiResponse({ status: 401, description: 'Invalid or missing API Key' })
  async getReportData(@Headers('x-api-key') apiKey: string) {
    // Validate API Key from environment variable
    const validApiKey = process.env.LAMBDA_API_KEY;
    
    if (!apiKey || !validApiKey || apiKey !== validApiKey) {
      throw new UnauthorizedException('Invalid or missing API Key');
    }
    
    return this.serversService.findAll({});
  }

  @Get()
  @ApiOperation({ summary: 'Liste paginée des serveurs (tous les rôles authentifiés)' })
  @ApiResponse({ status: 200, description: 'Liste paginée : { data, meta }' })
  findAll(@Query() query: QueryServersDto) {
    return this.serversService.findAll(query);
  }

  @Post()
  @Roles(RoleName.ADMIN, RoleName.DEVOPS)
  @ApiOperation({ summary: 'Enregistrer un serveur (ADMIN, DEVOPS)' })
  @ApiResponse({ status: 201, description: 'Serveur créé' })
  @ApiResponse({ status: 404, description: 'Environnement introuvable' })
  create(@Body() dto: CreateServerDto) {
    return this.serversService.create(dto);
  }

  @Get(':id/status')
  @ApiOperation({ summary: "Statut courant et disponibilité 24 h d'un serveur" })
  @ApiParam({ name: 'id', description: 'UUID du serveur' })
  @ApiResponse({ status: 200, description: 'Statut et résumé de disponibilité' })
  @ApiResponse({ status: 404, description: 'Serveur introuvable' })
  getStatus(@Param('id', ParseUUIDPipe) id: string) {
    return this.serversService.getStatus(id);
  }

  @Get(':id')
  @ApiOperation({ summary: "Détail d'un serveur avec sa dernière mesure" })
  @ApiParam({ name: 'id', description: 'UUID du serveur' })
  @ApiResponse({ status: 200, description: 'Serveur trouvé (champ latest_metric)' })
  @ApiResponse({ status: 404, description: 'Serveur introuvable' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.serversService.findOne(id);
  }

  @Patch(':id')
  @Roles(RoleName.ADMIN, RoleName.DEVOPS)
  @ApiOperation({ summary: 'Modifier un serveur ou son statut (ADMIN, DEVOPS)' })
  @ApiParam({ name: 'id', description: 'UUID du serveur' })
  @ApiResponse({ status: 200, description: 'Serveur mis à jour' })
  @ApiResponse({ status: 400, description: 'Un serveur TERMINATED ne peut plus changer de statut' })
  @ApiResponse({ status: 404, description: 'Serveur ou environnement introuvable' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateServerDto) {
    return this.serversService.update(id, dto);
  }

  @Delete(':id')
  @Roles(RoleName.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Supprimer un serveur (ADMIN uniquement)',
    description: "Supprime aussi en cascade ses applications, métriques, règles d'alerte et alertes.",
  })
  @ApiParam({ name: 'id', description: 'UUID du serveur' })
  @ApiResponse({ status: 200, description: 'Serveur supprimé' })
  @ApiResponse({ status: 404, description: 'Serveur introuvable' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.serversService.remove(id);
  }
  /**`n   * Admin endpoint to link servers to EC2 instances
   */
  @Post('link-ec2')
  @Public()
  @ApiOperation({ summary: 'Link servers to EC2 instances (Admin, requires API Key)' })
  @ApiHeader({ name: 'X-API-Key', required: true })
  async linkEC2(@Headers('x-api-key') apiKey: string, @Body() body: { serverId: string; instanceId: string; region: string }[]) {
    const validApiKey = process.env.LAMBDA_API_KEY;
    if (!apiKey || !validApiKey || apiKey !== validApiKey) {
      throw new UnauthorizedException('Invalid or missing API Key');
    }
    const results = [];
    for (const link of body) {
      await this.serversService.update(link.serverId, { cloudInstanceId: link.instanceId, cloudRegion: link.region });
      results.push({ serverId: link.serverId, instanceId: link.instanceId });
    }
    return { message: 'Servers linked successfully', results };
  }
}
