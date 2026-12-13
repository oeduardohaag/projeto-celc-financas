export function formatarMoeda(valor) {
  return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export function formatarData(dataIso) {
  if (!dataIso) return '-'
  const partes = String(dataIso).split('T')[0].split('-')
  if (partes.length !== 3) return ''
  const [ano, mes, dia] = partes
  return `${dia}/${mes}/${ano}`
}

export function calcularIdade(dataIso) {
  if (!dataIso) return null
  const [ano, mes, dia] = String(dataIso).split('T')[0].split('-').map(Number)
  if (!ano || !mes || !dia) return null
  const hoje = new Date()
  let idade = hoje.getFullYear() - ano
  if (hoje.getMonth() + 1 < mes || (hoje.getMonth() + 1 === mes && hoje.getDate() < dia)) idade--
  return idade
}

export function formatarTelefone(telefone) {
  if (!telefone) return ''
  const numeros = String(telefone).replace(/\D/g, '')
  if (numeros.length === 11) return numeros.replace(/^(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3')
  if (numeros.length === 10) return numeros.replace(/^(\d{2})(\d{4})(\d{4})$/, '($1) $2-$3')
  return telefone
}

export function formatarCPF(cpf) {
  if (!cpf) return ''
  const numeros = String(cpf).replace(/\D/g, '')
  if (numeros.length === 11) return numeros.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4')
  return cpf
}
