import { useState, type ChangeEvent } from 'react';
import { Coins, Play } from 'lucide-react';
import toast from 'react-hot-toast';
import { useSettings } from '../hooks/useSettings';
import { useTheme, type ThemePreference } from '../context/ThemeContext';
import {
  readIntroPrefs,
  requestIntroReplay,
  writeIntroPrefs,
  type IntroPrefs,
} from '../components/intro/introPrefs';

export default function SettingsPage() {
  const {
    baseCurrency,
    updateBaseCurrency,
    initialBalance,
    updateInitialBalance,
    expectedIncome: dbExpectedIncome,
    updateExpectedIncome,
    loadingSettings,
  } = useSettings();
  const { preference, systemTheme, setPreference } = useTheme();
  const [updatingCurrency, setUpdatingCurrency] = useState(false);
  const [draftExpectedIncome, setDraftExpectedIncome] = useState<string | null>(null);
  const [updatingInitialBalance, setUpdatingInitialBalance] = useState(false);
  const [draftInitialBalance, setDraftInitialBalance] = useState<string | null>(null);
  const [introPrefs, setIntroPrefs] = useState<IntroPrefs>(readIntroPrefs);

  const updateIntroPrefs = (patch: Partial<IntroPrefs>) => {
    const next = { ...introPrefs, ...patch };
    writeIntroPrefs(next);
    setIntroPrefs(next);
  };

  const localInitialBalance = draftInitialBalance ?? String(initialBalance);
  const localExpectedIncome =
    draftExpectedIncome ?? (dbExpectedIncome !== null ? String(dbExpectedIncome) : '');

  const handleCurrencyChange = async (e: ChangeEvent<HTMLSelectElement>) => {
    const newCurrency = e.target.value;
    setUpdatingCurrency(true);
    try {
      await updateBaseCurrency(newCurrency);
      toast.success('Moeda base atualizada!');
    } catch (err: unknown) {
      console.error(err);
      const message = err instanceof Error ? err.message : 'Erro desconhecido';
      toast.error(`Erro ao atualizar: ${message}`);
    } finally {
      setUpdatingCurrency(false);
    }
  };

  if (loadingSettings) return <div className="page-loading">Carregando…</div>;

  return (
    <div className="settings-page">
      <div className="settings-card card">
        <div className="card-header">
          <Coins size={20} />
          <span>Preferências</span>
        </div>

        <div className="form-group" style={{ marginTop: 16 }}>
          <label htmlFor="settings-currency">Moeda Base</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <select
              id="settings-currency"
              className="form-control"
              value={baseCurrency}
              onChange={handleCurrencyChange}
              disabled={updatingCurrency}
              style={{ maxWidth: 250 }}
            >
              <option value="EUR">Euro (€)</option>
              <option value="BRL">Real Brasileiro (R$)</option>
              <option value="USD">Dólar Americano ($)</option>
            </select>
            {updatingCurrency && (
              <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Atualizando...</span>
            )}
          </div>
          <p className="form-hint">
            A moeda base será exibida em todo o aplicativo (dashboard, transações, etc).
          </p>
        </div>

        <div className="form-group" style={{ marginTop: 24 }}>
          <label htmlFor="settings-theme">Aparência</label>
          <select
            id="settings-theme"
            className="form-control"
            value={preference}
            onChange={(e) => setPreference(e.target.value as ThemePreference)}
            style={{ maxWidth: 250 }}
          >
            <option value="system">
              Sistema ({systemTheme === 'dark' ? 'Escuro' : 'Claro'})
            </option>
            <option value="light">Claro</option>
            <option value="dark">Escuro</option>
          </select>
          <p className="form-hint">
            Por padrão o aplicativo acompanha o tema do seu sistema operacional.
          </p>
        </div>

        <div className="form-group" style={{ marginTop: 24 }}>
          <label htmlFor="settings-intro-enabled">Abertura</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label className="settings-check">
              <input
                id="settings-intro-enabled"
                type="checkbox"
                className="custom-checkbox"
                checked={introPrefs.enabled}
                onChange={(e) => updateIntroPrefs({ enabled: e.target.checked })}
              />
              Mostrar a animação ao abrir o app
            </label>
            <label className="settings-check">
              <input
                type="checkbox"
                className="custom-checkbox"
                checked={introPrefs.sound}
                onChange={(e) => updateIntroPrefs({ sound: e.target.checked })}
              />
              Tocar sons (abertura e ao zerar as pendentes)
            </label>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ alignSelf: 'flex-start' }}
              onClick={requestIntroReplay}
            >
              <Play size={14} aria-hidden="true" />
              Ver abertura
            </button>
          </div>
          <p className="form-hint">
            Vale só para este dispositivo. Ela aparece uma vez cada vez que você abre o app. Alguns
            navegadores só liberam o som depois que você interage com a página; no app instalado ele
            costuma tocar direto.
          </p>
        </div>

        <div className="form-group" style={{ marginTop: 24 }}>
          <label htmlFor="settings-initial-balance">Saldo Inicial</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <input
              id="settings-initial-balance"
              type="number"
              step="0.01"
              className="form-control"
              value={localInitialBalance}
              onChange={(e) => setDraftInitialBalance(e.target.value)}
              onBlur={async () => {
                const raw = localInitialBalance;
                setDraftInitialBalance(null);
                const val = parseFloat(raw);
                if (Number.isNaN(val) || val === initialBalance) return;
                setUpdatingInitialBalance(true);
                try {
                  await updateInitialBalance(val);
                  toast.success('Saldo inicial atualizado!');
                } catch (err: unknown) {
                  console.error(err);
                  const message = err instanceof Error ? err.message : 'Erro desconhecido';
                  toast.error(`Erro ao atualizar: ${message}`);
                } finally {
                  setUpdatingInitialBalance(false);
                }
              }}
              disabled={updatingInitialBalance}
              placeholder="Ex: 1500,00"
              style={{ maxWidth: 250 }}
            />
            {updatingInitialBalance && (
              <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Atualizando...</span>
            )}
          </div>
          <p className="form-hint">
            Este valor é adicionado ao saldo total da sua conta para refletir a quantia que você
            tinha antes de começar a rastrear transações.
          </p>
        </div>

        <div className="form-group" style={{ marginTop: 24 }}>
          <label htmlFor="settings-expected-income">Receita Mensal Esperada</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <input
              id="settings-expected-income"
              type="number"
              step="0.01"
              className="form-control"
              value={localExpectedIncome}
              onChange={(e) => setDraftExpectedIncome(e.target.value)}
              onBlur={async () => {
                const raw = localExpectedIncome;
                setDraftExpectedIncome(null);
                const val = parseFloat(raw);
                const newVal = Number.isNaN(val) ? null : val;
                if (newVal === dbExpectedIncome) return;
                try {
                  await updateExpectedIncome(newVal);
                  toast.success('Receita esperada atualizada!');
                } catch (err: unknown) {
                  console.error(err);
                  const message = err instanceof Error ? err.message : 'Erro desconhecido';
                  toast.error(`Erro ao atualizar receita: ${message}`);
                }
              }}
              placeholder="Ex: 3500,00"
              style={{ maxWidth: 250 }}
            />
          </div>
          <p className="form-hint">
            Valor fixo usado para projetar a "Saúde Financeira". Deixe em branco para o app estimar
            automaticamente pelo menor mês de entradas do seu histórico.
          </p>
        </div>
      </div>
    </div>
  );
}
