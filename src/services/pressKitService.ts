export interface CanalInputRider {
  canal: number
  descricao: string
  tipoMicOuDi: string
  pedestal?: string
}

export interface PressKitData {
  nomeBanda: string
  slogan: string
  generos: string[]
  cidadeOrigem: string
  anoFundacao: string
  fotoBandaUrl: string
  driveMaterialUrl: string // Link do Google Drive com vídeos, fotos em alta, logos e flyers
  releaseBiografia: string
  formacaoPalco: {
    musicos: number
    equipeTecnica: number
    descricao: string
    integrantes: { funcao: string; instrumento: string }[]
  }
  repertorioDestaques: string[]
  linksOficiais: {
    instagram: string
    youtube: string
    spotify: string
    whatsappContato: string
  }
  // Rider Técnico (Aba separada para quando o som for contratado por terceiros)
  riderTecnico: {
    observacaoUso: string
    canaisInput: CanalInputRider[]
    exigenciasPaSom: string
    mesaDigitalExigida: string
    sistemaMonitoracao: string
    energiaEletrica: string
    dimensoesPalcoMinimo: string
    bateriaExigencia: string
  }
}

const STORAGE_KEY = 'stageflow_presskit_v3'

const DEFAULT_PRESSKIT: PressKitData = {
  nomeBanda: '',
  slogan: '',
  generos: [],
  cidadeOrigem: '',
  anoFundacao: '',
  fotoBandaUrl: '',
  driveMaterialUrl: '',
  releaseBiografia: '',
  formacaoPalco: {
    musicos: 0,
    equipeTecnica: 0,
    descricao: '',
    integrantes: [],
  },
  repertorioDestaques: [],
  linksOficiais: {
    instagram: '',
    youtube: '',
    spotify: '',
    whatsappContato: '',
  },
  riderTecnico: {
    observacaoUso: 'Este rider é aplicável exclusivamente quando a estrutura de som e iluminação for fornecida por empresa terceirizada ou pelo contratante do evento.',
    exigenciasPaSom: '',
    mesaDigitalExigida: '',
    sistemaMonitoracao: '',
    energiaEletrica: '',
    dimensoesPalcoMinimo: '',
    bateriaExigencia: '',
    canaisInput: [],
  },
}

class PressKitService {
  getData(): PressKitData {
    try {
      const data = localStorage.getItem(STORAGE_KEY)
      if (data) {
        return JSON.parse(data)
      }
    } catch (e) {
      console.error('Erro ao ler press kit do localStorage:', e)
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_PRESSKIT))
    return DEFAULT_PRESSKIT
  }

  saveData(newData: Partial<PressKitData>): PressKitData {
    try {
      const current = this.getData()
      const updated = { ...current, ...newData }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
      return updated
    } catch (e) {
      console.error('Erro ao salvar press kit:', e)
      return { ...DEFAULT_PRESSKIT, ...newData }
    }
  }

  gerarTextoWhatsApp(data: PressKitData): string {
    return `🔥 *MATERIAL DE APRESENTAÇÃO • ${data.nomeBanda}* 🔥

Olá! Tudo bem? Segue a apresentação oficial da *${data.nomeBanda}* para o seu evento:

🎸 *Estilo Musical:* ${data.generos.join(' • ')}
📍 *Origem:* ${data.cidadeOrigem}
👥 *Formação:* ${data.formacaoPalco.descricao}

🎤 *Sobre o Show:*
${data.releaseBiografia.slice(0, 280)}...

🎶 *Destaques do Repertório:*
${data.repertorioDestaques.slice(0, 3).map((h) => `• ${h}`).join('\n')}

📁 *VÍDEOS, FOTOS & MATERIAL NO GOOGLE DRIVE:*
Acesse nossa pasta oficial com vídeos ao vivo dos shows, fotos em alta resolução, logo transparente e artes para flyers:
👉 ${data.driveMaterialUrl}

📲 *Contratação de Shows:*
WhatsApp Produção: ${data.linksOficiais.whatsappContato}
Instagram: ${data.linksOficiais.instagram}

Ficamos à disposição para montar a proposta perfeita para o seu evento! 🚀`
  }

  gerarTextoRiderWhatsApp(data: PressKitData): string {
    return `🎛️ *RIDER TÉCNICO & MAPA DE ÁUDIO • ${data.nomeBanda}* 🎛️
*(Para uso exclusivo da equipe técnica de som contratada por terceiros)*

👥 *Formação de Palco:* 4 Músicos (Voz, Guitarra, Baixo, Bateria) + 1 Roadie
📍 *Origem:* ${data.cidadeOrigem}

🔊 *Sistema de P.A.:*
${data.riderTecnico.exigenciasPaSom}

🎚️ *Mesa de Som & Monitoração:*
• ${data.riderTecnico.mesaDigitalExigida}
• ${data.riderTecnico.sistemaMonitoracao}

⚡ *Energia Elétrica & Palco:*
• ${data.riderTecnico.energiaEletrica}
• Dimensões mínimas: ${data.riderTecnico.dimensoesPalcoMinimo}
• ${data.riderTecnico.bateriaExigencia}

📋 *Input List (Canais principais):*
${data.riderTecnico.canaisInput.slice(0, 8).map((ch) => `Ch ${ch.canal} - ${ch.descricao} (${ch.tipoMicOuDi})`).join('\n')}

Dúvidas técnicas com o líder da banda: ${data.linksOficiais.whatsappContato}`
  }
}

export const pressKitService = new PressKitService()
