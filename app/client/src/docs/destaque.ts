// Cores do código. As cores vêm do CSS (--codigo-*), então claro e escuro usam o mesmo HTML.
import { createCssVariablesTheme, createHighlighterCoreSync, type ThemedToken } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import bash from 'shiki/langs/bash.mjs'
import css from 'shiki/langs/css.mjs'
import docker from 'shiki/langs/docker.mjs'
import ini from 'shiki/langs/ini.mjs'
import json from 'shiki/langs/json.mjs'
import nginx from 'shiki/langs/nginx.mjs'
import sql from 'shiki/langs/sql.mjs'
import toml from 'shiki/langs/toml.mjs'
import tsx from 'shiki/langs/tsx.mjs'
import yaml from 'shiki/langs/yaml.mjs'

const tema = createCssVariablesTheme({ name: 'fluxstack', variablePrefix: '--codigo-', variableDefaults: {} })

const shiki = createHighlighterCoreSync({
  themes: [tema],
  langs: [bash, css, docker, ini, json, nginx, sql, toml, tsx, yaml],
  engine: createJavaScriptRegexEngine(),
})

const APELIDOS: Record<string, string> = { ts: 'tsx', env: 'ini', dockerfile: 'docker' }

/** Uma lista de linhas, cada uma com seus pedaços coloridos. */
export function destacar(codigo: string, lang: string): ThemedToken[][] {
  const nome = APELIDOS[lang] ?? lang
  const conhecida = shiki.getLoadedLanguages().includes(nome)
  return shiki.codeToTokensBase(codigo, { lang: conhecida ? nome : 'text', theme: 'fluxstack' })
}
