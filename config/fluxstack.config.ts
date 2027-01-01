/**
 * A configuração do framework numa peça só, como os plugins a recebem em `context.config`.
 * Os campos moram em node_modules/fluxstack/config/system/ e mudam pelo `.env`.
 */
export {
  fluxStackConfig,
  fluxStackConfig as config,
  fluxStackConfig as default,
  type FluxStackConfig,
} from './system/fluxstack.config'
