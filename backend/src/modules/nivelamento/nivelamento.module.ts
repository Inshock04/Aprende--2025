import { Module } from '@nestjs/common';
import { NivelamentoController } from './nivelamento.controller';
import { NivelamentoService } from './nivelamento.service';

@Module({
  controllers: [NivelamentoController],
  providers: [NivelamentoService],
  exports: [NivelamentoService],
})
export class NivelamentoModule {}
