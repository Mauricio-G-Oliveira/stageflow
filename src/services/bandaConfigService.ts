export interface BandaConfig {
  nomeBanda: string
  generoMusical: string
  cidadeEstado: string
  slogan: string
  responsavelNome: string
  responsavelCpf: string
  responsavelTelefone: string
  responsavelEmail: string
  chavePix: string
  bancoPix: string
  formacaoDescricao: string
  tempoMedioShow: string
  instagram: string
  youtube: string
  spotify: string
  logoUrl?: string
}

const STORAGE_KEY = 'stageflow_banda_config_v2'

const DEFAULT_CONFIG: BandaConfig = {
  nomeBanda: '',
  generoMusical: '',
  cidadeEstado: '',
  slogan: '',
  responsavelNome: 'Mauricio G. Oliveira',
  responsavelCpf: '',
  responsavelTelefone: '',
  responsavelEmail: 'mauriciogoulart.deoliveira37@gmail.com',
  chavePix: '',
  bancoPix: '',
  formacaoDescricao: '',
  tempoMedioShow: '',
  instagram: '',
  youtube: '',
  spotify: '',
}

class BandaConfigService {
  getConfig(): BandaConfig {
    try {
      const data = localStorage.getItem(STORAGE_KEY)
      if (data) {
        return { ...DEFAULT_CONFIG, ...JSON.parse(data) }
      }
    } catch (e) {
      console.error('Erro ao ler configurações da banda do localStorage:', e)
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_CONFIG))
    return DEFAULT_CONFIG
  }

  saveConfig(newConfig: Partial<BandaConfig>): BandaConfig {
    try {
      const current = this.getConfig()
      const updated = { ...current, ...newConfig }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
      return updated
    } catch (e) {
      console.error('Erro ao salvar configurações da banda:', e)
      return { ...DEFAULT_CONFIG, ...newConfig }
    }
  }
}

export const bandaConfigService = new BandaConfigService()
