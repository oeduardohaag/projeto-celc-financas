import { useDadosGraficos } from '../hooks/useDadosGraficos'
import { formatarMoeda } from '../utils/formatacao'
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { Eye, EyeOff } from 'lucide-react'
import './Graficos.css'
import PopoverFiltro from '../components/PopoverFiltro'
import { motion } from 'motion/react'

const cores = [
  '#D4AF37',
  '#263746',
  '#16a34a',
  '#2563eb',
  '#8B9BAA',
  '#a8861f',
  '#0b0e12',
  '#b91c1c',
]

function Graficos() {
  const {
    carregando, anoSelecionado, setAnoSelecionado, origemSelecionada, setOrigemSelecionada,
    mostrarMeta, setMostrarMeta, anosDisponiveis, dadosMensais, dadosDistribuicao, dadosDistribuicaoDespesas,
    criterioDataPizza, setCriterioDataPizza,
  } = useDadosGraficos()

  return (
    <main className="graficos-page">
      <header className="graficos-header">
        <div>
          <span className="page-label">GESTÃO FINANCEIRA</span>
          <h1>Gráficos</h1>
          <p>Visualize e compare as movimentações financeiras da CELC.</p>
        </div>

        <div className="graficos-filtros">
          <PopoverFiltro className="graficos-campo" id="filtro-ano-grafico" label="Ano" value={anoSelecionado} onChange={(e) => setAnoSelecionado(e.target.value)} options={anosDisponiveis.map((ano) => ({ value: ano, label: ano }))} />

          <PopoverFiltro className="graficos-campo" id="filtro-origem-grafico" label="Origem" value={origemSelecionada} onChange={(e) => setOrigemSelecionada(e.target.value)} options={[
            { value: 'todas', label: 'Todas as origens' },
            { value: 'Criciúma', label: 'Criciúma' },
            { value: 'Araranguá', label: 'Araranguá' },
          ]} />

        </div>
      </header>

      <motion.section className="charts-grid" initial="hidden" animate="visible" variants={{ hidden: {}, visible: { transition: { staggerChildren: .07 } } }}>
        <motion.article className="chart-card" variants={{ hidden: { opacity: 0, y: 8 }, visible: { opacity: 1, y: 0, transition: { duration: .18 } } }}>
          <div className="chart-heading chart-heading-flex">
            <div>
              <h2>Receitas e Despesas ({anoSelecionado})</h2>
              <p>Comparativo mensal com linha de meta de arrecadação.</p>
            </div>

            <motion.button
              type="button"
              className={`toggle-meta-button ${mostrarMeta ? 'ativo' : ''}`}
              onClick={() => setMostrarMeta((anterior) => !anterior)}
              whileTap={{ scale: .96 }}
              whileHover={{ y: -1 }}
              transition={{ duration: .14 }}
            >
              {mostrarMeta ? <EyeOff size={16} /> : <Eye size={16} />}
              {mostrarMeta ? 'Ocultar meta' : 'Mostrar meta'}
            </motion.button>
          </div>

          <div className="chart-container">
            {carregando ? (
              <div className="chart-vazio"><span className="loading-inline"><span className="loading-spinner" aria-hidden="true" />Carregando dados do gráfico...</span></div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={dadosMensais}
                  margin={{ top: 20, right: 20, left: 15, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e5e9ef"
                  />

                  <XAxis dataKey="mes" />
                  <YAxis
                    width={85}
                    tickFormatter={(valor) =>
                      valor >= 1000 ? `R$ ${(valor / 1000).toFixed(1)}k` : `R$ ${valor}`
                    }
                  />

                  <Tooltip formatter={(valor) => formatarMoeda(valor)} />
                  <Legend />

                  <Bar
                    dataKey="receitas"
                    name="Receitas"
                    fill="#16a34a"
                    radius={[5, 5, 0, 0]}
                    barSize={28}
                  />

                  <Bar
                    dataKey="despesas"
                    name="Despesas"
                    fill="#9b1a1a"
                    radius={[5, 5, 0, 0]}
                    barSize={28}
                  />

                  {mostrarMeta && (
                    <Line
                      type="monotone"
                      dataKey="meta"
                      name="Meta de Arrecadação"
                      stroke="#2563eb"
                      strokeWidth={3}
                      dot={{ r: 4, fill: '#2563eb' }}
                      activeDot={{ r: 6 }}
                    />
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </div>
        </motion.article>

        <motion.section className="charts-distribuicao" aria-label="Distribuição por classificação" variants={{ hidden: {}, visible: { transition: { staggerChildren: .06 } } }}>
          <div className="distribuicao-controles">
            <span className="distribuicao-controles-label">Considerar pela</span>
            <div className="distribuicao-segmentado" role="group" aria-label="Critério de data da distribuição">
              {[
                { valor: 'pagamento', texto: 'Data de pagamento' },
                { valor: 'vencimento', texto: 'Data de vencimento' },
              ].map((opcao) => (
                <motion.button key={opcao.valor} type="button" className={`distribuicao-segmento${criterioDataPizza === opcao.valor ? ' ativo' : ''}`} onClick={() => setCriterioDataPizza(opcao.valor)} whileTap={{ scale: .97 }} transition={{ duration: .15 }} aria-pressed={criterioDataPizza === opcao.valor}>
                  {criterioDataPizza === opcao.valor && <motion.span className="distribuicao-segmento-indicador" layoutId="criterio-data-distribuicao" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <span>{opcao.texto}</span>
                </motion.button>
              ))}
            </div>
          </div>
          {[
            { classificacao: 'Receitas', descricao: 'Proporção das entradas agrupadas por categoria.', dados: dadosDistribuicao, vazio: 'Nenhuma receita registrada.', cor: '#16a34a' },
            { classificacao: 'Despesas', descricao: 'Proporção das saídas agrupadas por categoria.', dados: dadosDistribuicaoDespesas, vazio: 'Nenhuma despesa registrada.', cor: '#9b1a1a' },
          ].map(({ classificacao, descricao, dados, vazio, cor }) => (
            <motion.article className={`chart-card chart-card-pizza chart-card-${classificacao.toLowerCase()}`} key={classificacao} variants={{ hidden: { opacity: 0, y: 8 }, visible: { opacity: 1, y: 0, transition: { duration: .18 } } }}>
              <div className="chart-heading">
                <span className="chart-classificacao" style={{ '--classificacao-color': cor }}>{classificacao}</span>
                <h2>Distribuição de {classificacao} ({anoSelecionado})</h2>
                <p>{descricao}</p>
              </div>

              <div className="chart-container">
                {carregando ? (
                  <div className="chart-vazio"><span className="loading-inline"><span className="loading-spinner" aria-hidden="true" />Carregando dados do gráfico...</span></div>
                ) : dados.length === 0 ? (
                  <div className="chart-vazio">{vazio}</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dados}
                        dataKey="valor"
                        nameKey="nome"
                        cx="50%"
                        cy="50%"
                        innerRadius={72}
                        outerRadius={122}
                        paddingAngle={3}
                        label={({ nome, percent }) => `${nome} (${(percent * 100).toFixed(0)}%)`}
                      >
                        {dados.map((item, indice) => (
                          <Cell key={item.nome} fill={cores[indice % cores.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(valor) => formatarMoeda(valor)} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </motion.article>
          ))}
        </motion.section>
      </motion.section>
    </main>
  )
}

export default Graficos
