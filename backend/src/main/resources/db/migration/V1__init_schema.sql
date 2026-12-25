-- StageFlow V1: Initial Schema (Baseline)
CREATE TABLE IF NOT EXISTS tb_usuarios (
    id VARCHAR(255) PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    senha VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL,
    telefone VARCHAR(100),
    instrumento VARCHAR(255),
    plan_type VARCHAR(50) NOT NULL,
    subscription_status VARCHAR(50) NOT NULL,
    monthly_fee NUMERIC(10, 2),
    expires_at TIMESTAMP,
    last_payment_date TIMESTAMP,
    tenant_id VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_usuario_email ON tb_usuarios (email);
CREATE INDEX IF NOT EXISTS idx_usuario_tenant ON tb_usuarios (tenant_id);

CREATE TABLE IF NOT EXISTS tb_eventos (
    id VARCHAR(255) PRIMARY KEY,
    titulo VARCHAR(255) NOT NULL,
    tipo_evento VARCHAR(100),
    data_evento DATE NOT NULL,
    status VARCHAR(50) NOT NULL,
    horario_montagem VARCHAR(50),
    horario_passagem_som VARCHAR(50),
    horario_inicio_show VARCHAR(50),
    tempo_show_minutos INTEGER,
    numero_sets INTEGER,
    intervalo_minutos INTEGER,
    local_nome VARCHAR(255),
    endereco VARCHAR(255),
    cidade VARCHAR(100),
    estado VARCHAR(50),
    contratante_nome VARCHAR(255),
    contratante_telefone VARCHAR(100),
    contratante_documento VARCHAR(100),
    fechado_por_nome VARCHAR(255),
    comissao_valor NUMERIC(19, 2),
    cache_total NUMERIC(10, 2),
    cache_por_musico NUMERIC(10, 2),
    valor_sinal NUMERIC(10, 2),
    forma_pagamento VARCHAR(50),
    chave_pix_pagamento VARCHAR(255),
    observacoes TEXT,
    tenant_id VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_evento_data ON tb_eventos (data_evento);
CREATE INDEX IF NOT EXISTS idx_evento_tenant ON tb_eventos (tenant_id);

CREATE TABLE IF NOT EXISTS tb_musicos (
    id VARCHAR(255) PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    instrumento VARCHAR(255),
    telefone VARCHAR(100),
    email VARCHAR(255),
    cache_padrao NUMERIC(10, 2),
    chave_pix VARCHAR(255),
    ativo BOOLEAN,
    tenant_id VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_musico_tenant ON tb_musicos (tenant_id);

CREATE TABLE IF NOT EXISTS tb_repertorio (
    id VARCHAR(255) PRIMARY KEY,
    titulo VARCHAR(255) NOT NULL,
    artista VARCHAR(255) NOT NULL,
    tom VARCHAR(10),
    genero VARCHAR(100),
    duracao VARCHAR(50),
    link_cifra VARCHAR(500),
    link_audio VARCHAR(500),
    observacoes TEXT,
    documento_nome VARCHAR(255),
    documento_tipo VARCHAR(50),
    documento_conteudo_texto TEXT,
    ativa BOOLEAN,
    tenant_id VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_musica_titulo ON tb_repertorio (titulo);
CREATE INDEX IF NOT EXISTS idx_musica_tenant ON tb_repertorio (tenant_id);

CREATE TABLE IF NOT EXISTS tb_contratos (
    id VARCHAR(255) PRIMARY KEY,
    numero_contrato VARCHAR(100) NOT NULL,
    evento_id VARCHAR(255),
    modelo VARCHAR(100),
    status VARCHAR(50),
    dados_json TEXT,
    tenant_id VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_contrato_numero ON tb_contratos (numero_contrato);
CREATE INDEX IF NOT EXISTS idx_contrato_tenant ON tb_contratos (tenant_id);

CREATE TABLE IF NOT EXISTS tb_equipamentos_locacao (
    id VARCHAR(255) PRIMARY KEY,
    codigo VARCHAR(100) NOT NULL,
    nome VARCHAR(255) NOT NULL,
    categoria VARCHAR(100) NOT NULL,
    marca_modelo VARCHAR(255),
    quantidade_total INTEGER,
    quantidade_disponivel INTEGER,
    valor_diaria NUMERIC(10, 2),
    estado VARCHAR(100),
    observacoes TEXT,
    tenant_id VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_equipamento_codigo ON tb_equipamentos_locacao (codigo);
CREATE INDEX IF NOT EXISTS idx_equipamento_tenant ON tb_equipamentos_locacao (tenant_id);

CREATE TABLE IF NOT EXISTS tb_locacoes (
    id VARCHAR(255) PRIMARY KEY,
    numero_contrato VARCHAR(100) NOT NULL,
    cliente_nome VARCHAR(255) NOT NULL,
    cliente_documento VARCHAR(100),
    cliente_telefone VARCHAR(100),
    cliente_email VARCHAR(255),
    evento_nome VARCHAR(255) NOT NULL,
    local_evento VARCHAR(255),
    data_retirada_entrega VARCHAR(100),
    data_evento DATE,
    data_devolucao VARCHAR(100),
    status VARCHAR(50) NOT NULL,
    itens_json TEXT,
    inclui_operador_som BOOLEAN,
    valor_operador_som NUMERIC(19, 2),
    inclui_transporte_frete BOOLEAN,
    valor_frete NUMERIC(19, 2),
    desconto NUMERIC(19, 2),
    valor_total NUMERIC(10, 2),
    valor_sinal NUMERIC(10, 2),
    forma_pagamento VARCHAR(50),
    chave_pix VARCHAR(255),
    observacoes TEXT,
    tenant_id VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_locacao_numero ON tb_locacoes (numero_contrato);
CREATE INDEX IF NOT EXISTS idx_locacao_tenant ON tb_locacoes (tenant_id);
