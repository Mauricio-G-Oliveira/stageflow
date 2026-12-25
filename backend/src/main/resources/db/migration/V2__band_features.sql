-- StageFlow V2: Band Operations, Show PDFs, Maps, Consumacao, YouTube Playlist & Asset Inventory

-- 1. Agenda / Shows: mapa, consumacao e PDF do repertorio do show
ALTER TABLE tb_eventos ADD COLUMN IF NOT EXISTS link_mapa VARCHAR(1000);
ALTER TABLE tb_eventos ADD COLUMN IF NOT EXISTS tem_consumacao BOOLEAN;
ALTER TABLE tb_eventos ADD COLUMN IF NOT EXISTS repertorio_pdf_nome VARCHAR(255);
ALTER TABLE tb_eventos ADD COLUMN IF NOT EXISTS repertorio_pdf_url TEXT;

-- 2. Repertorio: link dedicado do YouTube e armazenamento persistente do PDF
ALTER TABLE tb_repertorio ADD COLUMN IF NOT EXISTS link_youtube VARCHAR(500);
ALTER TABLE tb_repertorio ADD COLUMN IF NOT EXISTS documento_url TEXT;

-- 3. Musicos / Equipe: categoria (musico | roadie | tecnico)
ALTER TABLE tb_musicos ADD COLUMN IF NOT EXISTS categoria VARCHAR(50);

-- 4. Inventario patrimonial de som e equipamentos da banda
CREATE TABLE IF NOT EXISTS tb_equipamentos_banda (
    id VARCHAR(255) PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    categoria VARCHAR(100) NOT NULL,
    marca_modelo VARCHAR(255),
    quantidade INTEGER NOT NULL DEFAULT 1,
    valor_pago NUMERIC(10, 2) NOT NULL DEFAULT 0,
    data_compra DATE NOT NULL,
    forma_pagamento VARCHAR(100),
    quem_pagou VARCHAR(255),
    observacoes TEXT,
    tenant_id VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_equip_banda_tenant ON tb_equipamentos_banda (tenant_id);
