-- StageFlow V3: Biblioteca Geral + Repertorios-Modelo A, B, C + Repertorio Independente por Evento

-- 1. Evoluir tb_repertorio com duracao em segundos, etiquetas multiplas (A,B,C) e status de preparo
ALTER TABLE tb_repertorio ADD COLUMN IF NOT EXISTS duracao_segundos INTEGER NOT NULL DEFAULT 0;
ALTER TABLE tb_repertorio ADD COLUMN IF NOT EXISTS tipos VARCHAR(30) DEFAULT '';
ALTER TABLE tb_repertorio ADD COLUMN IF NOT EXISTS status_preparo VARCHAR(30) NOT NULL DEFAULT 'PRONTA';

-- 2. Evoluir tb_eventos com tipo_repertorio (A, B ou C)
ALTER TABLE tb_eventos ADD COLUMN IF NOT EXISTS tipo_repertorio VARCHAR(10);

-- 3. Repertorios-Modelo A, B e C
CREATE TABLE IF NOT EXISTS tb_repertorio_modelos (
    id VARCHAR(255) PRIMARY KEY,
    tipo VARCHAR(10) NOT NULL,
    nome VARCHAR(255) NOT NULL,
    descricao TEXT,
    tenant_id VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL,
    CONSTRAINT uk_modelo_tenant_tipo UNIQUE (tenant_id, tipo)
);

CREATE TABLE IF NOT EXISTS tb_repertorio_modelo_blocos (
    id VARCHAR(255) PRIMARY KEY,
    modelo_id VARCHAR(255) NOT NULL REFERENCES tb_repertorio_modelos(id) ON DELETE CASCADE,
    nome VARCHAR(255) NOT NULL,
    ordem INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS tb_repertorio_modelo_itens (
    id VARCHAR(255) PRIMARY KEY,
    modelo_id VARCHAR(255) NOT NULL REFERENCES tb_repertorio_modelos(id) ON DELETE CASCADE,
    bloco_id VARCHAR(255) REFERENCES tb_repertorio_modelo_blocos(id) ON DELETE CASCADE,
    musica_id VARCHAR(255) NOT NULL REFERENCES tb_repertorio(id) ON DELETE CASCADE,
    ordem INTEGER NOT NULL,
    is_reserva BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT uk_modelo_musica UNIQUE (modelo_id, musica_id)
);

-- 4. Repertorio independente por evento/show
CREATE TABLE IF NOT EXISTS tb_evento_repertorio_blocos (
    id VARCHAR(255) PRIMARY KEY,
    evento_id VARCHAR(255) NOT NULL REFERENCES tb_eventos(id) ON DELETE CASCADE,
    nome VARCHAR(255) NOT NULL,
    ordem INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS tb_evento_repertorio_itens (
    id VARCHAR(255) PRIMARY KEY,
    evento_id VARCHAR(255) NOT NULL REFERENCES tb_eventos(id) ON DELETE CASCADE,
    bloco_id VARCHAR(255) REFERENCES tb_evento_repertorio_blocos(id) ON DELETE CASCADE,
    musica_id VARCHAR(255) NOT NULL REFERENCES tb_repertorio(id) ON DELETE CASCADE,
    ordem INTEGER NOT NULL,
    is_reserva BOOLEAN NOT NULL DEFAULT FALSE,
    is_pedido_cliente BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT uk_evento_musica UNIQUE (evento_id, musica_id)
);

CREATE INDEX IF NOT EXISTS idx_modelo_bloco ON tb_repertorio_modelo_blocos (modelo_id, ordem);
CREATE INDEX IF NOT EXISTS idx_modelo_item ON tb_repertorio_modelo_itens (modelo_id, ordem);
CREATE INDEX IF NOT EXISTS idx_evento_rep_bloco ON tb_evento_repertorio_blocos (evento_id, ordem);
CREATE INDEX IF NOT EXISTS idx_evento_rep_item ON tb_evento_repertorio_itens (evento_id, ordem);
