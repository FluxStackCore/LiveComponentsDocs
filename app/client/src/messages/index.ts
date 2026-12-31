import { createI18n } from '../framework/i18n'
import type { Texts } from '../framework/translate'
import en from './en'
import ptBR from './pt-BR'

export const i18n = createI18n({ 'pt-BR': ptBR }, { en })
export const { getT, getLang, href, LanguageSwitch } = i18n

/** Para as props de uma tela client: `textos: TextsOf<'busca'>`. */
export type TextsOf<Group extends keyof typeof ptBR> = Texts<keyof (typeof ptBR)[Group] & string>
