import type { ReactNode } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Clock,
  EyeOff,
  Filter,
  Hash,
  History,
  LayoutDashboard,
  PenTool,
  RotateCcw,
  Settings,
  Tag,
  Trash2,
  Upload,
  type LucideIcon,
} from 'lucide-react';

function HelpSection({ icon: Icon, title, intro, children }: { icon: LucideIcon; title: string; intro: string; children: ReactNode }) {
  return (
    <section className="help-section">
      <h3 className="help-section-title">
        <span className="help-section-icon" aria-hidden="true">
          <Icon size={20} />
        </span>
        {title}
      </h3>
      <div className="help-section-body">
        <p>{intro}</p>
        {children}
      </div>
    </section>
  );
}

function Callout({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="help-callout">
      <AlertTriangle size={16} aria-hidden="true" />
      <span>
        <strong>{label}:</strong> {children}
      </span>
    </div>
  );
}

function InlineIcon({ icon: Icon }: { icon: LucideIcon }) {
  return <Icon size={14} className="inline-icon" aria-hidden="true" />;
}

export default function HelpPage() {
  return (
    <div className="settings-page help-page">
      <div className="settings-card card">
        <div className="help-header">
          <BookOpen size={24} aria-hidden="true" />
          <h2>Central de Ajuda</h2>
        </div>

        <p className="help-intro">
          Bem-vindo ao guia completo do Finance Tracker. Aqui você encontra não apenas o passo a passo de como usar
          cada tela, mas também <strong>melhores práticas</strong> e <strong>dicas</strong> de como manter suas
          finanças sempre organizadas e seus gráficos precisos.
        </p>

        <div className="help-sections">
          <HelpSection
            icon={LayoutDashboard}
            title="Dashboard e Gráficos"
            intro="O Dashboard é a central de controle. Ele resume todas as suas movimentações confirmadas do mês."
          >
            <ul>
              <li>
                <strong>Cartões de Resumo:</strong> Exibem o total de Entradas, Saídas e o valor Poupado no mês (e o
                Saldo Líquido em meses já encerrados). A porcentagem compara com o mês anterior; no mês em andamento,
                a comparação é feita com os mesmos dias do mês passado.
              </li>
              <li>
                <strong>
                  Detalhamento por Categoria <InlineIcon icon={BarChart3} />:
                </strong>{' '}
                Barras com o gasto de cada categoria. Clique em uma barra para abrir o Histórico já filtrado por ela.
              </li>
              <li>
                <strong>Ritmo de Gastos:</strong> Gasto acumulado dia a dia no mês selecionado, comparado com o mesmo
                período do mês anterior.
              </li>
              <li>
                <strong>Contas Fixas:</strong> Acompanha as categorias essenciais usando o gasto do mês anterior como
                referência. Valores recebidos na categoria são descontados do gasto. A conta é marcada como paga quando
                as cobranças alcançam as do mês anterior, ou manualmente por você.
              </li>
              <li>
                <strong>Saúde Financeira:</strong> Avalia automaticamente como está o seu mês projetando entradas
                futuras e subtraindo suas contas fixas. A barra colorida exibe o seu nível de comprometimento, indo do
                Excelente ao Crítico.
              </li>
              <li>
                <strong>
                  Filtros Rápidos <InlineIcon icon={Filter} />:
                </strong>{' '}
                No topo da tela, você pode trocar de mês e ano para comparar seus resultados atuais com os anteriores.
                O período escolhido fica no endereço da página.
              </li>
            </ul>
            <Callout label="Atenção">
              Transações pendentes aparecem como "sem categoria" nos gráficos. Processe a aba "Pendentes" para que seus
              gráficos fiquem precisos.
            </Callout>
          </HelpSection>

          <HelpSection
            icon={Upload}
            title="Importar Transações (Arquivos CSV)"
            intro="A importação traz as transações do extrato do seu banco para o sistema."
          >
            <ul>
              <li>
                <strong>Como usar:</strong> Clique no botão "Importar", selecione o arquivo gerado pelo seu banco e
                aguarde.
              </li>
              <li>
                <strong>Formatos suportados:</strong> Apenas arquivos CSV. N26, Nubank e Sparkasse são reconhecidos
                automaticamente; para outros bancos, você escolhe as colunas de data, descrição e valor.
              </li>
              <li>
                <strong>O que acontece:</strong> O sistema lê o arquivo e cria as transações. As que batem com uma
                regra automática já entram categorizadas no Histórico; as demais vão para a aba "Pendentes".
                Transações que já existem (mesma data, descrição e valor) são ignoradas, então você pode importar o
                mesmo extrato de novo sem duplicar.
              </li>
            </ul>
            <Callout label="Dica">
              Se você criar regras de categorização automática na aba "Categorias" antes de importar, as transações
              importadas já chegam categorizadas.
            </Callout>
          </HelpSection>

          <HelpSection
            icon={Clock}
            title="Processando Transações Pendentes"
            intro='A aba Pendentes é a sua "caixa de entrada" financeira. É aqui que você classifica suas importações.'
          >
            <ul>
              <li>
                <strong>Categorização Rápida:</strong> Escolha uma categoria no menu suspenso. A transação é confirmada
                e movida para o Histórico.
              </li>
              <li>
                <strong>Ações em Lote:</strong> Selecione várias transações nas caixas de seleção para categorizá-las
                ou excluí-las de uma só vez pela barra que aparece no topo.
              </li>
              <li>
                <strong>
                  Ignorar em Relatórios <InlineIcon icon={EyeOff} />:
                </strong>{' '}
                Útil para transferências entre contas suas ou pagamentos de cartão de crédito. A transação fica riscada
                e sai dos gráficos de despesas e receitas.
              </li>
            </ul>
          </HelpSection>

          <HelpSection
            icon={History}
            title="Gerenciando o Histórico"
            intro='O Histórico contém os dados definitivos. Diferente das "Pendentes", tudo aqui já está categorizado.'
          >
            <ul>
              <li>
                <strong>Edição e Exclusão:</strong> Encontre a transação no Histórico para alterar a categoria ou
                excluí-la <InlineIcon icon={Trash2} />. Também é possível excluir várias de uma vez pelas caixas de
                seleção.
              </li>
              <li>
                <strong>
                  Mover para Pendentes <InlineIcon icon={RotateCcw} />:
                </strong>{' '}
                Tira a categoria da transação e a devolve para a aba Pendentes.
              </li>
              <li>
                <strong>
                  Ignorar em Relatórios <InlineIcon icon={EyeOff} />:
                </strong>{' '}
                Exclui a transação dos gráficos e dos cálculos de saúde financeira, ideal para transferências.
              </li>
              <li>
                <strong>Navegação:</strong> Use a busca e os filtros (mês, ano, categoria, tipo e status) para
                encontrar transações. Os filtros ficam no endereço da página, então você pode voltar a eles depois.
              </li>
            </ul>
          </HelpSection>

          <HelpSection
            icon={Tag}
            title="Organização de Categorias"
            intro="Um bom controle financeiro depende de uma boa categorização. Aqui você gerencia isso e cria automações."
          >
            <ul>
              <li>
                <strong>
                  Criando e Editando <InlineIcon icon={PenTool} />:
                </strong>{' '}
                Crie categorias definindo um nome, uma cor e um único Tipo: Receita (salário, freelas, vendas), Despesa
                Essencial (contas fixas do mês), Economia ou Investimento (não conta como gasto) ou Despesa Variável
                (todo o resto).
              </li>
              <li>
                <strong>
                  Categorização Automática (Regras) <InlineIcon icon={Hash} />:
                </strong>{' '}
                Crie regras para que transações sejam categorizadas automaticamente por palavras-chave na descrição (ex:
                "UBER" &rarr; Transporte). Ao salvar, a regra já é aplicada às pendentes que combinam com ela.
              </li>
              <li>
                <strong>Evite Excesso:</strong> Não crie categorias muito específicas. Prefira grupos como "Delivery",
                "Mercado", "Lazer", "Transporte", etc.
              </li>
            </ul>
          </HelpSection>

          <HelpSection icon={Settings} title="Configurações do Sistema" intro="Personalize a sua experiência de uso.">
            <ul>
              <li>
                <strong>Moeda Base:</strong> Define a moeda (€, R$ ou US$) exibida em todos os valores do sistema.
              </li>
              <li>
                <strong>Aparência:</strong> Claro, escuro ou seguindo o sistema. Também dá para alternar pelo botão no
                topo da página.
              </li>
              <li>
                <strong>Saldo Inicial:</strong> Quanto você tinha antes de começar a registrar transações. Ajuste até o
                saldo acumulado bater com o do seu banco.
              </li>
              <li>
                <strong>Receita Mensal Esperada:</strong> Valor usado para projetar a Saúde Financeira. Em branco, o
                app estima pelo histórico das suas entradas.
              </li>
            </ul>
          </HelpSection>
        </div>
      </div>
    </div>
  );
}
