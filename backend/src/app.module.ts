import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { envConfig } from './config/env.config';
import { geminiConfig } from './config/gemini.config';
import { SupabaseModule } from './integrations/supabase/supabase.module';
import { ActivitiesModule } from './modules/activities/activities.module';
import { DiagnosticoModule } from './modules/diagnostico/diagnostico.module';
import { HealthModule } from './modules/health/health.module';
import { InsightsModule } from './modules/insights/insights.module';
import { NivelamentoModule } from './modules/nivelamento/nivelamento.module';
import { StudentsModule } from './modules/students/students.module';
import { TeachersModule } from './modules/teachers/teachers.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../.env'],
      load: [envConfig, geminiConfig],
    }),
    SupabaseModule,
    HealthModule,
    ActivitiesModule,
    DiagnosticoModule,
    StudentsModule,
    TeachersModule,
    InsightsModule,
    NivelamentoModule,
  ],
})
export class AppModule {}
