-- Aviso de falhas (GET /api/saude/alerta): saude_eventos passa a aceitar, além do backup, as falhas que
-- avisam quem cuida do sistema: a Equipe sem conseguir entrar e respostas de formulário recusadas.
-- Só amplia os tipos aceitos; nada do que já existe muda. Rode este arquivo inteiro no SQL Editor, uma vez.

alter table public.saude_eventos drop constraint if exists saude_eventos_tipo_check;
alter table public.saude_eventos add constraint saude_eventos_tipo_check
  check (tipo in ('backup', 'login_indisponivel', 'formulario_recusado'));
