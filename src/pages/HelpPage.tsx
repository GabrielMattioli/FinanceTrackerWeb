import { BookOpen, LayoutDashboard, Clock, History, Tag, Settings, Upload, BarChart3, Filter, AlertTriangle, PenTool, Trash2, EyeOff, RotateCcw, Hash } from 'lucide-react';

export default function HelpPage() {
    return (
        <div className="settings-page" style={{ paddingBottom: '40px' }}>
            <div className="settings-card card">
                <div className="card-header" style={{ marginBottom: 20 }}>
                    <BookOpen size={24} style={{ color: 'var(--accent)' }} />
                    <span style={{ fontSize: 20, fontWeight: 600 }}>Central de Ajuda</span>
                </div>

                <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '16px', borderRadius: '8px', marginBottom: '32px', borderLeft: '4px solid var(--accent)' }}>
                    <p style={{ margin: 0, color: 'var(--text-primary)', fontSize: 15, lineHeight: 1.6 }}>
                        Bem-vindo ao guia completo do Finance Tracker. Aqui você encontra não apenas o passo a passo de como usar cada tela, mas também <strong>melhores práticas</strong> e <strong>dicas</strong> de como manter suas finanças sempre organizadas e seus gráficos precisos.
                    </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>

                    {/* Dashboard */}
                    <div className="help-section">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                            <div style={{ padding: '8px', backgroundColor: 'var(--accent-light)', borderRadius: '8px' }}>
                                <LayoutDashboard size={20} style={{ color: 'var(--accent)' }} />
                            </div>
                            <h4 style={{ margin: 0, fontSize: 18, color: 'var(--text-primary)', fontWeight: 600 }}>Dashboard e Gráficos</h4>
                        </div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6, paddingLeft: '42px' }}>
                            <p style={{ marginBottom: '12px' }}>O Dashboard é a central de controle. Ele resume todas as suas movimentações confirmadas do mês.</p>
                            <ul style={{ paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
                                <li><strong>Cartões de Resumo:</strong> Exibem o total de Entradas, Saídas e o valor Poupado no mês (e o Saldo Líquido em meses já encerrados). A porcentagem compara com o mês anterior; no mês em andamento, a comparação é feita com os mesmos dias do mês passado.</li>
                                <li><strong>Detalhamento por Categoria <BarChart3 size={14} style={{ display: 'inline', verticalAlign: 'middle' }} />:</strong> Barras com o gasto de cada categoria. Clique em uma barra para abrir o Histórico já filtrado por ela.</li>
                                <li><strong>Ritmo de Gastos:</strong> Gasto acumulado dia a dia no mês selecionado, comparado com o mesmo período do mês anterior.</li>
                                <li><strong>Contas Fixas:</strong> Acompanha as categorias essenciais usando o gasto do mês anterior como referência. Você pode marcar uma conta como paga manualmente.</li>
                                <li><strong>Saúde Financeira:</strong> Avalia automaticamente como está o seu mês projetando entradas futuras e subtraindo suas contas fixas. A barra colorida exibe o seu nível de comprometimento com cores diferentes, indo do Verde (Excelente) ao Vermelho (Crítico).</li>
                                <li><strong>Filtros Rápidos <Filter size={14} style={{ display: 'inline', verticalAlign: 'middle' }} />:</strong> No topo da tela, você pode facilmente trocar de mês e ano para comparar seus resultados atuais com os anteriores.</li>
                            </ul>
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', backgroundColor: 'rgba(255, 171, 0, 0.1)', padding: '12px', borderRadius: '6px' }}>
                                <AlertTriangle size={16} color="#FFAB00" style={{ flexShrink: 0, marginTop: '2px' }} />
                                <span style={{ fontSize: '13px', color: 'var(--text-primary)' }}><strong>Atenção:</strong> Transações pendentes aparecem como "sem categoria" nos gráficos. Certifique-se de processar a aba "Pendentes" para que seus gráficos fiquem precisos.</span>
                            </div>
                        </div>
                    </div>

                    {/* Importação */}
                    <div className="help-section">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                            <div style={{ padding: '8px', backgroundColor: 'var(--accent-light)', borderRadius: '8px' }}>
                                <Upload size={20} style={{ color: 'var(--accent)' }} />
                            </div>
                            <h4 style={{ margin: 0, fontSize: 18, color: 'var(--text-primary)', fontWeight: 600 }}>Importar Transações (Arquivos CSV)</h4>
                        </div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6, paddingLeft: '42px' }}>
                            <p style={{ marginBottom: '12px' }}>A funcionalidade de importação é a maneira de importar as transações do seu banco para o sistema.</p>
                            <ul style={{ paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <li><strong>Como usar:</strong> Clique no botão "Importar", selecione o arquivo gerado pelo seu banco e aguarde.</li>
                                <li><strong>Formatos suportados:</strong> O sistema suporta <strong>APENAS</strong> arquivos no formato CSV.</li>
                                <li><strong>O que acontece:</strong> O sistema lê o arquivo e cria as transações. As que batem com uma regra automática já entram categorizadas no Histórico; as demais vão para a aba "Pendentes". Transações que já existem (mesma data, descrição e valor) são ignoradas, então você pode importar o mesmo extrato de novo sem duplicar.</li>
                            </ul>
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', backgroundColor: 'rgba(255, 171, 0, 0.1)', padding: '12px', borderRadius: '6px' }}>
                                <AlertTriangle size={16} color="#FFAB00" style={{ flexShrink: 0, marginTop: '2px' }} />
                                <span style={{ fontSize: '13px', color: 'var(--text-primary)' }}><strong>Dica:</strong> Se voce criar categorias automáticas na aba "Categorias" antes de importar os dados, o sistema irá categorizar as transações importadas com base nas regras criadas.</span>
                            </div>
                        </div>
                    </div>

                    {/* Pendentes e Conciliação */}
                    <div className="help-section">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                            <div style={{ padding: '8px', backgroundColor: 'var(--accent-light)', borderRadius: '8px' }}>
                                <Clock size={20} style={{ color: 'var(--accent)' }} />
                            </div>
                            <h4 style={{ margin: 0, fontSize: 18, color: 'var(--text-primary)', fontWeight: 600 }}>Processando Transações Pendentes</h4>
                        </div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6, paddingLeft: '42px' }}>
                            <p style={{ marginBottom: '12px' }}>A aba Pendentes é a sua "caixa de entrada" financeira. É aqui que você classifica suas importações.</p>
                            <ul style={{ paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
                                <li><strong>Categorização Rápida:</strong> Escolha uma categoria no menu suspenso. A transação será automaticamente confirmada e movida para o Histórico.</li>
                                <li><strong>Ações em Lote:</strong> Você pode selecionar múltiplas transações usando as caixas de seleção na esquerda para categorizá-las ou excluí-las de uma só vez usando a barra que aparecerá no topo.</li>
                                <li><strong>Ignorar em Relatórios <EyeOff size={14} style={{ display: 'inline', verticalAlign: 'middle' }} />:</strong> Útil para transferências entre contas da mesma titularidade ou pagamentos de cartão de crédito. Isso risca a transação e a esconde dos gráficos de despesas e receitas.</li>
                            </ul>
                        </div>
                    </div>

                    {/* Histórico */}
                    <div className="help-section">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                            <div style={{ padding: '8px', backgroundColor: 'var(--accent-light)', borderRadius: '8px' }}>
                                <History size={20} style={{ color: 'var(--accent)' }} />
                            </div>
                            <h4 style={{ margin: 0, fontSize: 18, color: 'var(--text-primary)', fontWeight: 600 }}>Gerenciando o Histórico</h4>
                        </div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6, paddingLeft: '42px' }}>
                            <p style={{ marginBottom: '12px' }}>O Histórico contém os dados definitivos. Diferente das "Pendentes", tudo aqui ja esta categorizado.</p>
                            <ul style={{ paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <li><strong>Edição e Exclusão:</strong> Cometeu um erro? Não tem problema. Encontre a transação no Histórico e você poderá alterar a categoria, ou excluí-la <Trash2 size={14} style={{ display: 'inline', verticalAlign: 'middle' }} />. Você também pode excluir múltiplas transações usando as caixas de seleção.</li>
                                <li><strong>Mover para Pendentes <RotateCcw size={14} style={{ display: 'inline', verticalAlign: 'middle' }} />:</strong> Caso queira descategorizar uma transação e retorná-la para a aba Pendentes.</li>
                                <li><strong>Ignorar em Relatórios <EyeOff size={14} style={{ display: 'inline', verticalAlign: 'middle' }} />:</strong> Permite excluir a transação dos gráficos e cálculos de saúde financeira, ideal para transferências.</li>
                                <li><strong>Navegação:</strong> Use a barra de busca e os filtros (mês, ano, categoria) para encontrar transações específicas.</li>
                            </ul>
                        </div>
                    </div>

                    {/* Categorias */}
                    <div className="help-section">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                            <div style={{ padding: '8px', backgroundColor: 'var(--accent-light)', borderRadius: '8px' }}>
                                <Tag size={20} style={{ color: 'var(--accent)' }} />
                            </div>
                            <h4 style={{ margin: 0, fontSize: 18, color: 'var(--text-primary)', fontWeight: 600 }}>Organização de Categorias</h4>
                        </div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6, paddingLeft: '42px' }}>
                            <p style={{ marginBottom: '12px' }}>Um bom controle financeiro depende de uma boa categorização. Aqui você gerencia isso e cria automações.</p>
                            <ul style={{ paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <li><strong>Criando e Editando <PenTool size={14} style={{ display: 'inline', verticalAlign: 'middle' }} />:</strong> Crie novas categorias definindo um nome, uma cor e um único Tipo: Entrada Principal (salário), Despesa Essencial (contas fixas do mês), Economia ou Investimento (não conta como gasto) ou Despesa Variável (todo o resto).</li>
                                <li><strong>Categorização Automática (Regras) <Hash size={14} style={{ display: 'inline', verticalAlign: 'middle' }} />:</strong> Na aba de automação, você pode criar regras para que futuras transações sejam categorizadas automaticamente com base em palavras-chave na descrição (ex: "UBER" &rarr; Transporte).</li>
                                <li><strong>Evite Excesso:</strong> Cuidado para não criar categorias muito específicas. Prefira grupos como "Delivery", "Mercado", "Lazer", "Transporte", etc.</li>
                            </ul>
                        </div>
                    </div>

                    {/* Configurações */}
                    <div className="help-section">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                            <div style={{ padding: '8px', backgroundColor: 'var(--accent-light)', borderRadius: '8px' }}>
                                <Settings size={20} style={{ color: 'var(--accent)' }} />
                            </div>
                            <h4 style={{ margin: 0, fontSize: 18, color: 'var(--text-primary)', fontWeight: 600 }}>Configurações do Sistema</h4>
                        </div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6, paddingLeft: '42px' }}>
                            <p style={{ marginBottom: '12px' }}>Personalize a sua experiência de uso no site.</p>
                            <ul style={{ paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <li><strong>Moeda Base:</strong> Ajuste o símbolo monetário (R$, $, €, etc) que acompanha todos os valores do sistema. Ao alterar aqui, todas as telas passam a exibir o novo símbolo instantaneamente.</li>
                                <li><strong>Tema / Aparência:</strong> Alterne entre os modos claro e escuro no topo da página para melhor visualização.</li>
                            </ul>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
}
