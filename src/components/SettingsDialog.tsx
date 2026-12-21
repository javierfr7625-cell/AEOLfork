import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Download, Upload } from 'lucide-react';
import type { UserProgress } from '../types';
import { exportProgressJson, parseImportedProgress } from '../utils/storage';
import { isAndroidApp, saveBackupOnAndroid } from '../utils/native';
import type { ThemeName } from '../utils/theme';
import { ModalDialog } from './ModalDialog';
import { ThemePicker } from './ThemePicker';

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
  progress: UserProgress;
  onImportProgress: (progress: UserProgress) => void;
  onResetProgress: () => void;
  theme: ThemeName;
  onThemeChange: (theme: ThemeName) => void;
}

export function SettingsDialog({
  open,
  onClose,
  progress,
  onImportProgress,
  onResetProgress,
  theme,
  onThemeChange,
}: SettingsDialogProps) {
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [importFeedback, setImportFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (open) setImportFeedback(null);
  }, [open]);

  const handleExport = async () => {
    const json = exportProgressJson(progress);
    const date = new Date().toISOString().slice(0, 10);
    // En Android no hay carpeta de Descargas del navegador: se guarda con su propio sistema
    if (isAndroidApp) {
      try {
        const text = await saveBackupOnAndroid(`aeol-progreso-${date}.json`, json);
        setImportFeedback({ type: 'ok', text });
      } catch {
        setImportFeedback({ type: 'error', text: 'No se pudo guardar la copia.' });
      }
      return;
    }
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aeol-progreso-${date}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setImportFeedback({ type: 'ok', text: 'Copia guardada en tu carpeta de Descargas.' });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedProgress(text);
      onImportProgress(imported);
      setImportFeedback({ type: 'ok', text: 'Datos importados y restaurados correctamente.' });
    } catch (err) {
      setImportFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'No se pudo importar el archivo.',
      });
    }
  };

  const totalAttemptsCount = useMemo(
    () => Object.values(progress.attemptsByTest).reduce((acc, list) => acc + list.length, 0),
    [progress.attemptsByTest]
  );
  const failedQuestionsCount = useMemo(
    () => Object.values(progress.questionErrors).filter((count) => count > 0).length,
    [progress.questionErrors]
  );

  return (
    <>
      <ModalDialog
        open={open}
        onClose={onClose}
        labelledBy="settings-title"
        maxWidthClass="max-w-md"
      >
        <div className="p-5">
          <h1 id="settings-title" className="text-[17px] font-bold tracking-tight">
            Ajustes
          </h1>

          <div className="mt-4">
            <ThemePicker theme={theme} onChange={onThemeChange} />
          </div>

          <h2 className="text-[13px] font-semibold mt-6">Tus datos</h2>
          <p className="text-[13px] text-label-2 mt-1">
            Exporta tu progreso en JSON para guardarlo o pasarlo a otro ordenador.
          </p>

          <dl className="mt-3 rounded-[10px] bg-fill px-3.5 divide-y divide-sep text-[13px]">
            <div className="flex items-center justify-between py-2">
              <dt className="text-label-2">Intentos registrados</dt>
              <dd className="font-medium tabular-nums">{totalAttemptsCount}</dd>
            </div>
            <div className="flex items-center justify-between py-2">
              <dt className="text-label-2">Preguntas falladas</dt>
              <dd className="font-medium tabular-nums">{failedQuestionsCount}</dd>
            </div>
            <div className="flex items-center justify-between py-2">
              <dt className="text-label-2">Preguntas marcadas</dt>
              <dd className="font-medium tabular-nums">{progress.flaggedQuestions.length}</dd>
            </div>
            <div className="flex items-center justify-between py-2">
              <dt className="text-label-2">Mejor racha en Reto</dt>
              <dd className="font-medium tabular-nums">{progress.bestRetoStreak}</dd>
            </div>
          </dl>

          {importFeedback && (
            <div
              className={`mt-3 px-3 py-2 rounded-lg text-[13px] font-medium ${
                importFeedback.type === 'ok'
                  ? 'bg-ok-soft text-ok-text'
                  : 'bg-bad-soft text-bad-text'
              }`}
            >
              {importFeedback.text}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-4">
            <button type="button" onClick={handleExport} className="btn btn-primary w-full">
              <Download className="w-4 h-4" />
              Exportar JSON
            </button>
            <label className="btn w-full cursor-pointer">
              <Upload className="w-4 h-4" />
              Importar JSON
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="sr-only"
              />
            </label>
          </div>

          <div className="flex items-center justify-between mt-5 pt-4 border-t border-sep">
            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="text-[13px] font-medium text-bad-text hover:underline"
            >
              Borrar mi progreso…
            </button>
            <button type="button" className="btn" onClick={onClose}>
              Cerrar
            </button>
          </div>
        </div>
      </ModalDialog>

      <ModalDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        labelledBy="reset-title"
        maxWidthClass="max-w-[300px]"
      >
        <div className="p-5 text-center">
          <span className="tile w-14 h-14 bg-sys-red mx-auto mb-3">
            <AlertTriangle className="w-8 h-8" />
          </span>
          <h1 id="reset-title" className="font-semibold text-[15px]">
            ¿Borrar tu progreso?
          </h1>
          <p className="text-[13px] text-label-2 mt-1.5">
            Se borrarán tus resultados, estadísticas, errores guardados y preguntas marcadas en todas las categorías. No se puede deshacer.
          </p>
          <div className="grid grid-cols-2 gap-2 mt-5">
            <button type="button" autoFocus className="btn" onClick={() => setResetConfirmOpen(false)}>
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                onResetProgress();
                setImportFeedback({ type: 'ok', text: 'Progreso borrado.' });
                setResetConfirmOpen(false);
              }}
            >
              Borrar
            </button>
          </div>
        </div>
      </ModalDialog>
    </>
  );
}
