/** Antes de a página aparecer: a escolha guardada, ou a do sistema. Vai no HTML, igual para todos. */
export const TEMA_ANTES_DE_PINTAR = `try{var t=localStorage.getItem('tema');if(t)document.documentElement.dataset.tema=t}catch(e){}`
