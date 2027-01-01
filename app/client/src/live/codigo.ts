/** O código de um quadro: só entra quem o recebeu. */
export const CODIGO = /^[a-z0-9]{12}$/
export const novoCodigo = () => crypto.randomUUID().replaceAll('-', '').slice(0, 12)
