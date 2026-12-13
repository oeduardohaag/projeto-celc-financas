import { useState, useEffect, useMemo } from 'react'
import { Plus, Trash2, Edit3, Users, X, Cake } from 'lucide-react'
import api from '../services/api'
import './Membros.css'
import { usePaginacao } from '../hooks/usePaginacao'
import Paginacao from '../components/Paginacao'
import ModalBase from '../components/ModalBase'
import PopoverFiltro from '../components/PopoverFiltro'
import { AnimatePresence } from 'motion/react'
import { calcularIdade, formatarCPF, formatarData, formatarTelefone } from '../utils/formatacao'
import ConfirmDialog from '../components/ConfirmDialog'

function Membros() {
  const [membros, setMembros] = useState([])
  const [modalAberto, setModalAberto] = useState(false)
  const [membroEmEdicao, setMembroEmEdicao] = useState(null)
  const [carregando, setCarregando] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [confirmacaoMembro, setConfirmacaoMembro] = useState(null)
  const [confirmandoMembro, setConfirmandoMembro] = useState(false)
  const [feedbackMembro, setFeedbackMembro] = useState(null)

  // Estados dos filtros
  const [filtroNome, setFiltroNome] = useState('')
  const [filtroIdadeMin, setFiltroIdadeMin] = useState('')
  const [filtroIdadeMax, setFiltroIdadeMax] = useState('')
  const [filtroEstadoCivil, setFiltroEstadoCivil] = useState([])
  const [filtroSexo, setFiltroSexo] = useState('todos')

  // Campos do formulário (conforme o membroSchema.js)
  const [nome, setNome] = useState('')
  const [cpf, setCpf] = useState('')
  const [dataNascimento, setDataNascimento] = useState('')
  const [estadoCivil, setEstadoCivil] = useState('Solteiro')
  const [sexo, setSexo] = useState('Masculino')
  const [telefone, setTelefone] = useState('')
  const [filhos, setFilhos] = useState(0)

  // 1. BUSCAR MEMBROS AO CARREGAR A PÁGINA (GET /membros)
  async function carregarMembros() {
    try {
      setCarregando(true)
      const resposta = await api.get('/membros')

      const dadosRecebidos = Array.isArray(resposta.data)
        ? resposta.data
        : resposta.data.dados || resposta.data.membros || resposta.data.data || []

      setMembros(dadosRecebidos)
    } catch (erro) {
      console.error('Erro ao carregar membros:', erro)
      setFeedbackMembro({ tipo: 'error', title: 'Erro ao carregar membros', message: 'Não foi possível carregar a lista de membros.' })
      setMembros([])
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregarMembros()
  }, [])

  // Abre o modal para cadastro de novo membro
  function abrirModalCadastro() {
    setMembroEmEdicao(null)
    setNome('')
    setCpf('')
    setDataNascimento('')
    setEstadoCivil('Solteiro')
    setSexo('Masculino')
    setTelefone('')
    setFilhos(0)
    setModalAberto(true)
  }

  // Abre o modal para edição de um membro existente
  function abrirModalEdicao(membro) {
    const dataNasc = membro.data_nascimento || membro.dataNascimento
    setMembroEmEdicao(membro)
    setNome(membro.nome || '')
    setCpf(membro.cpf || '')
    setDataNascimento(dataNasc ? String(dataNasc).split('T')[0] : '')
    setEstadoCivil(membro.estado_civil || membro.estadoCivil || 'Solteiro')
    setSexo(membro.sexo || 'Masculino')
    setTelefone(membro.telefone || '')
    setFilhos(membro.filhos !== undefined ? membro.filhos : 0)
    setModalAberto(true)
  }

  // 2. CADASTRAR OU ATUALIZAR MEMBRO (POST /membros ou PUT /membros/:id)
  async function salvarMembro(evento) {
    evento.preventDefault()
    if (salvando) return

    if (!nome.trim() || !cpf.trim() || !telefone.trim() || !dataNascimento) {
      setFeedbackMembro({ tipo: 'warning', title: 'Campos obrigatórios', message: 'Preencha todos os campos obrigatórios.' })
      return
    }

    if (cpf.length !== 11) {
      setFeedbackMembro({ tipo: 'warning', title: 'CPF inválido', message: 'O CPF deve ter exatamente 11 dígitos.' })
      return
    }

    const dadosPayload = {
      nome: nome.trim(),
      cpf: cpf.trim(),
      data_nascimento: dataNascimento,
      estado_civil: estadoCivil,
      sexo,
      telefone: telefone.trim(),
      filhos: Number(filhos) || 0,
    }

    setSalvando(true)
    try {
      if (membroEmEdicao) {
        await api.put(`/membros/${membroEmEdicao.id || membroEmEdicao.membro_id}`, dadosPayload)
        setFeedbackMembro({ tipo: 'success', title: 'Membro atualizado', message: 'As alterações foram salvas com sucesso.' })
      } else {
        await api.post('/membros', dadosPayload)
        setFeedbackMembro({ tipo: 'success', title: 'Membro cadastrado', message: 'O membro foi cadastrado com sucesso.' })
      }

      setModalAberto(false)
      carregarMembros()
    } catch (erro) {
      console.error('Erro ao salvar membro:', erro)
      setFeedbackMembro({ tipo: 'error', title: 'Não foi possível salvar', message: erro.response?.data?.erro || 'Erro ao processar a operação.' })
    } finally {
      setSalvando(false)
    }
  }

  // 3. EXCLUIR MEMBRO (DELETE /membros/:id)
  async function excluirMembro(id) {
    setConfirmacaoMembro({ id })
  }

  async function confirmarExclusaoMembro() {
    if (!confirmacaoMembro || confirmandoMembro) return
    setConfirmandoMembro(true)
    try {
      await api.delete(`/membros/${confirmacaoMembro.id}`)
      setFeedbackMembro({ tipo: 'success', title: 'Membro excluído', message: 'O membro foi excluído com sucesso.' })
      setConfirmacaoMembro(null)
      carregarMembros()
    } catch (erro) {
      console.error('Erro ao excluir membro:', erro)
      setFeedbackMembro({ tipo: 'error', title: 'Não foi possível excluir', message: 'Erro ao tentar excluir o membro.' })
    } finally {
      setConfirmandoMembro(false)
    }
  }

  function limparFiltros() {
    setFiltroNome('')
    setFiltroIdadeMin('')
    setFiltroIdadeMax('')
    setFiltroEstadoCivil([])
    setFiltroSexo('todos')
  }

  // Lista filtrada por nome, idade (mín e máx), estado civil e sexo
  const membrosFiltrados = useMemo(() => {
    const termoNome = filtroNome.trim().toLowerCase()
    const min = filtroIdadeMin !== '' ? Number(filtroIdadeMin) : null
    const max = filtroIdadeMax !== '' ? Number(filtroIdadeMax) : null

    return membros.filter((membro) => {
      const matchNome =
        !termoNome || String(membro.nome || '').toLowerCase().includes(termoNome)

      const idade = calcularIdade(membro.data_nascimento || membro.dataNascimento)
      const matchIdadeMin = min === null || (idade !== null && idade >= min)
      const matchIdadeMax = max === null || (idade !== null && idade <= max)

      const estCivilMembro = membro.estado_civil || membro.estadoCivil || ''
      const matchEstadoCivil =
        !filtroEstadoCivil.length || filtroEstadoCivil.includes(estCivilMembro)

      const matchSexo = filtroSexo === 'todos' || membro.sexo === filtroSexo

      return matchNome && matchIdadeMin && matchIdadeMax && matchEstadoCivil && matchSexo
    })
  }, [membros, filtroNome, filtroIdadeMin, filtroIdadeMax, filtroEstadoCivil, filtroSexo])

  const mesAtual = new Date().getMonth() + 1
  const aniversariantesDoMes = membros.filter((membro) => {
    const dataNasc = membro.dataNascimento || membro.data_nascimento
    if (!dataNasc) return false
    const mes = parseInt(String(dataNasc).split('T')[0].split('-')[1], 10)
    return mes === mesAtual
  }).length

  const {
    paginaAtual,
    setPaginaAtual,
    totalPaginas,
    totalItens,
    itensPaginados: membrosPaginados,
  } = usePaginacao(membrosFiltrados, 10)

  useEffect(() => {
    setPaginaAtual(1)
  }, [
    filtroNome,
    filtroIdadeMin,
    filtroIdadeMax,
    filtroEstadoCivil,
    filtroSexo,
    setPaginaAtual
  ])

  return (
    <main className="membros-page">
      <header className="membros-header">
        <div>
          <span className="page-label">GESTÃO INSTITUCIONAL</span>
          <h1>Membros</h1>
          <p>Gerencie o cadastro de membros da CELC.</p>
        </div>

        <button
          type="button"
          className="novo-membro-button"
          onClick={abrirModalCadastro}
        >
          <Plus size={18} />
          Novo membro
        </button>
      </header>

      <section className="membros-resumo">
        <article className="membro-resumo-card">
          <div className="membro-resumo-icon">
            <Users size={22} />
          </div>
          <div>
            <span>Total de Membros</span>
            <strong>{membros.length}</strong>
            <small>Membros registados no sistema</small>
          </div>
          <div className="aniversario-resumo-icon">
            <Cake size={22} />
          </div>
          <div>
            <span>Aniversariantes deste mês</span>
            <strong>{aniversariantesDoMes}</strong>
            <small>Total de membro(s) de aniversário este mês</small>
          </div>
        </article>
      </section>

      <section className="membros-lista-section">
        <div className="membros-lista-header">
          <div>
            <h2>Membros Cadastrados</h2>
            <p>Consulte e gerencie as informações pessoais dos membros.</p>
          </div>
        </div>

        <div className="membros-filtros">
          <div className="membros-filtro-campo membros-filtro-nome">
            <label htmlFor="filtro-nome">Nome</label>
            <input
              id="filtro-nome"
              type="text"
              placeholder="Buscar por nome..."
              value={filtroNome}
              onChange={(e) => setFiltroNome(e.target.value)}
            />
          </div>

          <div className="membros-filtro-campo membros-filtro-idade">
            <label htmlFor="filtro-idade-min">Idade mín.</label>
            <input
              id="filtro-idade-min"
              type="number"
              min="0"
              max="130"
              placeholder="Ex.: 18"
              value={filtroIdadeMin}
              onChange={(e) => setFiltroIdadeMin(e.target.value)}
            />
          </div>

          <div className="membros-filtro-campo membros-filtro-idade">
            <label htmlFor="filtro-idade-max">Idade máx.</label>
            <input
              id="filtro-idade-max"
              type="number"
              min="0"
              max="130"
              placeholder="Ex.: 60"
              value={filtroIdadeMax}
              onChange={(e) => setFiltroIdadeMax(e.target.value)}
            />
          </div>

          <PopoverFiltro
            className="membros-filtro-campo"
            label="Estado Civil"
            resumo={filtroEstadoCivil.length === 0 ? 'Todos'
              : filtroEstadoCivil.length <= 2 ? filtroEstadoCivil.join(', ')
                : `${filtroEstadoCivil.length} selecionados`}
          >
            {['Solteiro', 'Casado', 'Separado', 'Divorciado', 'Viúvo'].map((opcao) => (
              <label className="popover-filtro-opcao" key={opcao}>
                <input type="checkbox" checked={filtroEstadoCivil.includes(opcao)} onChange={() => setFiltroEstadoCivil((atual) => atual.includes(opcao) ? atual.filter((item) => item !== opcao) : [...atual, opcao])} />
                <span>{opcao}</span>
              </label>
            ))}
          </PopoverFiltro>

          <PopoverFiltro className="membros-filtro-campo" id="filtro-sexo" label="Sexo" value={filtroSexo} onChange={(e) => setFiltroSexo(e.target.value)} options={[
            { value: 'todos', label: 'Todos' }, { value: 'Masculino', label: 'Masculino' }, { value: 'Feminino', label: 'Feminino' },
          ]} />

          <button
            type="button"
            className="limpar-filtros-button"
            onClick={limparFiltros}
          >
            Limpar
          </button>
        </div>

        <div className="membros-table-wrapper">
          <table className="membros-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>CPF</th>
                <th>Nascimento</th>
                <th>Estado Civil</th>
                <th>Sexo</th>
                <th>Telefone</th>
                <th>Filhos</th>
                <th>Ações</th>
              </tr>
            </thead>

            <tbody>
              {carregando ? (
                <tr>
                  <td colSpan="8" className="membros-vazios"><span className="loading-inline"><span className="loading-spinner" aria-hidden="true" />Carregando os membros...</span></td>
                </tr>
              ) : (
                membrosPaginados.map((membro) => (
                  <tr key={membro.id || membro.membro_id}>
                    <td>{membro.nome}</td>
                    <td>{formatarCPF(membro.cpf)}</td>
                    <td>{formatarData(membro.data_nascimento)}</td>
                    <td>{membro.estado_civil}</td>
                    <td>{membro.sexo}</td>
                    <td>{formatarTelefone(membro.telefone)}</td>
                    <td>{membro.filhos}</td>
                    <td className="actions-cell">
                      <button
                        type="button"
                        className="edit-button"
                        onClick={() => abrirModalEdicao(membro)}
                        aria-label={`Atualizar ${membro.nome}`}
                        title="Atualizar"
                      >
                        <Edit3 size={16} />
                      </button>
                      <button
                        type="button"
                        className="delete-button"
                        onClick={() => excluirMembro(membro.id || membro.membro_id)}
                        aria-label={`Excluir ${membro.nome}`}
                        title="Deletar"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}

              {!carregando && membrosFiltrados.length === 0 && (
                <tr>
                  <td colSpan="8" className="membros-vazios">
                    {membros.length === 0
                      ? 'Nenhum membro cadastrado.'
                      : 'Nenhum membro encontrado com os filtros aplicados.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          <Paginacao
            paginaAtual={paginaAtual}
            totalPaginas={totalPaginas}
            totalItens={totalItens}
            onMudarPagina={setPaginaAtual}
          />
        </div>
      </section>

      <AnimatePresence>
      {modalAberto && (
        <ModalBase className="modal-overlay" onClose={() => { if (!salvando) setModalAberto(false) }}>
          <section
            className="membro-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-titulo"
          >
            <header className="membro-modal-header">
              <div>
                <h2 id="modal-titulo">
                  {membroEmEdicao ? 'Atualizar membro' : 'Novo membro'}
                </h2>
                <p>Preencha os dados de acordo com as regras de cadastro.</p>
              </div>

              <button
                type="button"
                className="modal-close-button"
                onClick={() => { if (!salvando) setModalAberto(false) }}
                disabled={salvando}
                aria-label="Fechar janela"
              >
                <X size={21} />
              </button>
            </header>

            <form className="membro-form" onSubmit={salvarMembro}>
              <div className="membro-form-grid">
              <div className="membro-field"><label htmlFor="nome-membro">Nome Completo (Mín. 3 letras)</label>
              <input
                id="nome-membro"
                type="text"
                placeholder="Ex.: João da Silva"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
              /></div>

              <div className="membro-field"><label htmlFor="cpf-membro">CPF (Apenas 11 dígitos)</label>
              <input
                id="cpf-membro"
                type="text"
                maxLength={11}
                placeholder="Ex.: 11122233344"
                value={cpf}
                onChange={(e) => setCpf(e.target.value)}
                required
              /></div>

              <div className="membro-field"><label htmlFor="nascimento-membro">Data de Nascimento</label>
              <input
                id="nascimento-membro"
                type="date"
                value={dataNascimento}
                onChange={(e) => setDataNascimento(e.target.value)}
                required
              /></div>

              <PopoverFiltro className="membro-field" id="estado-civil" label="Estado Civil" value={estadoCivil} onChange={(e) => setEstadoCivil(e.target.value)} options={[
                { value: 'Solteiro', label: 'Solteiro' }, { value: 'Casado', label: 'Casado' },
                { value: 'Separado', label: 'Separado' }, { value: 'Divorciado', label: 'Divorciado' },
                { value: 'Viúvo', label: 'Viúvo' },
              ]} />

              <PopoverFiltro className="membro-field" id="sexo-membro" label="Sexo" value={sexo} onChange={(e) => setSexo(e.target.value)} options={[
                { value: 'Masculino', label: 'Masculino' }, { value: 'Feminino', label: 'Feminino' },
              ]} />

              <div className="membro-field"><label htmlFor="telefone-membro">Telefone (11 dígitos)</label>
              <input
                id="telefone-membro"
                type="text"
                maxLength={11}
                placeholder="Ex.: 48911112222"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                required
              /></div>

              <div className="membro-field"><label htmlFor="filhos-membro">Quantidade de Filhos</label>
              <input
                id="filhos-membro"
                type="number"
                min="0"
                step="1"
                placeholder="Ex.: 0"
                value={filhos}
                onChange={(e) => setFilhos(e.target.value)}
              /></div>

              </div>
              <div className="modal-actions">
                <button
                  type="button"
                  className="modal-cancel-button"
                  onClick={() => { if (!salvando) setModalAberto(false) }}
                  disabled={salvando}
                >
                  Cancelar
                </button>

                <button type="submit" className="modal-save-button" disabled={salvando} aria-busy={salvando}>
                  {salvando && <span className="loading-spinner" aria-hidden="true" />}
                  {salvando ? 'Salvando...' : (membroEmEdicao ? 'Salvar Alterações' : 'Cadastrar membro')}
                </button>
              </div>
            </form>
          </section>
        </ModalBase>
      )}
      </AnimatePresence>
      <ConfirmDialog open={Boolean(confirmacaoMembro || feedbackMembro)} feedback={feedbackMembro} title="Excluir membro?" description="Deseja realmente excluir este membro? Esta ação não pode ser desfeita." confirmLabel="Excluir membro" variant="danger" loading={confirmandoMembro} onCancel={() => { setConfirmacaoMembro(null); setFeedbackMembro(null) }} onConfirm={() => { setFeedbackMembro(null); confirmarExclusaoMembro() }} />
    </main>
  )
}

export default Membros
