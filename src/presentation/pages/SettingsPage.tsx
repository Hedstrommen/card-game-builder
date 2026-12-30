import { useRef, useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { getErrorMessage } from '../formatters';
import { useStudio } from '../StudioContext';

export function SettingsPage() {
  const { application, workspace, refreshWorkspace, showToast } = useStudio();
  const fileInputReference = useRef<HTMLInputElement>(null);
  const [pendingBackup, setPendingBackup] = useState<string | null>(null);
  const [pendingFileName, setPendingFileName] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleExport = async () => {
    setIsExporting(true);
    setErrorMessage('');

    try {
      const serializedBackup = await application.exportWorkspace();
      const backupBlob = new Blob([serializedBackup], { type: 'application/json' });
      const downloadUrl = URL.createObjectURL(backupBlob);
      const downloadLink = document.createElement('a');
      downloadLink.href = downloadUrl;
      downloadLink.download = `cardforge-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      URL.revokeObjectURL(downloadUrl);
      showToast('Your workspace backup was downloaded.');
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsExporting(false);
    }
  };

  const handleFileSelection = async (file: File | undefined) => {
    if (!file) return;
    setErrorMessage('');

    try {
      const serializedBackup = await file.text();
      JSON.parse(serializedBackup);
      setPendingBackup(serializedBackup);
      setPendingFileName(file.name);
    } catch {
      setErrorMessage('This file is not valid JSON. Choose a Cardforge backup file.');
    } finally {
      if (fileInputReference.current) {
        fileInputReference.current.value = '';
      }
    }
  };

  const handleImport = async () => {
    if (!pendingBackup) return;
    setIsImporting(true);
    setErrorMessage('');

    try {
      await application.importWorkspace(pendingBackup);
      await refreshWorkspace();
      showToast('Your workspace was restored from the backup.');
      setPendingBackup(null);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      setPendingBackup(null);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="page settings-page">
      <PageHeader
        eyebrow="Workspace settings"
        title="Your work, always yours."
        description="Manage local data, portable backups, and your Cardforge workspace."
      />

      {errorMessage && <div className="form-error" role="alert">{errorMessage}</div>}

      <div className="settings-grid">
        <section className="panel settings-card settings-card--wide">
          <div className="settings-card__heading">
            <span><Icon name="download" size={23} /></span>
            <div><h2>Backup & restore</h2><p>Take your entire workspace with you as a readable JSON file.</p></div>
          </div>
          <div className="backup-actions">
            <article>
              <Icon name="download" size={21} />
              <div><h3>Export workspace</h3><p>Download every card, collection, template, and version.</p></div>
              <button className="button button--secondary" onClick={handleExport} disabled={isExporting}>{isExporting ? 'Exporting…' : 'Download backup'}</button>
            </article>
            <article>
              <Icon name="upload" size={21} />
              <div><h3>Import workspace</h3><p>Replace this browser’s workspace with a Cardforge backup.</p></div>
              <input
                ref={fileInputReference}
                type="file"
                accept="application/json,.json"
                onChange={(changeEvent) => handleFileSelection(changeEvent.target.files?.[0])}
                hidden
              />
              <button className="button button--secondary" onClick={() => fileInputReference.current?.click()}>Choose JSON file</button>
            </article>
          </div>
          <p className="settings-card__footnote"><Icon name="info" size={15} /> Importing replaces local data. Export a current backup first if you may need it later.</p>
        </section>

        <section className="panel settings-card">
          <div className="settings-card__heading">
            <span><Icon name="check" size={23} /></span>
            <div><h2>Local-first storage</h2><p>No account, server, or tracking required.</p></div>
          </div>
          <div className="storage-status"><span className="storage-status__dot" /> Saved in this browser</div>
          <dl className="storage-list">
            <div><dt>Cards</dt><dd>{workspace.cards.length}</dd></div>
            <div><dt>Collections</dt><dd>{workspace.collections.length}</dd></div>
            <div><dt>Templates</dt><dd>{workspace.templates.length}</dd></div>
            <div><dt>Template versions</dt><dd>{workspace.templates.reduce((count, template) => count + template.versions.length, 0)}</dd></div>
          </dl>
          <p className="settings-card__footnote">Browser data can be cleared by your browser or operating system. Download backups regularly.</p>
        </section>

        <section className="panel settings-card">
          <div className="settings-card__heading">
            <span><Icon name="sparkles" size={23} /></span>
            <div><h2>A simple design loop</h2><p>A flexible workflow for iterative game design.</p></div>
          </div>
          <ol className="workflow-list">
            <li><span>1</span><div><strong>Shape a template</strong><p>Define fields and a layout you can reuse.</p></div></li>
            <li><span>2</span><div><strong>Create cards</strong><p>Fill in dynamic fields with a live preview.</p></div></li>
            <li><span>3</span><div><strong>Build collections</strong><p>Group the same cards in different ways.</p></div></li>
            <li><span>4</span><div><strong>Refine deliberately</strong><p>Save versions, restore them, and apply updates explicitly.</p></div></li>
          </ol>
        </section>
      </div>

      {pendingBackup && (
        <ConfirmDialog
          title="Replace this workspace?"
          description={`“${pendingFileName}” will replace all cards, collections, templates, and versions currently stored in this browser.`}
          confirmLabel="Import and replace"
          onConfirm={handleImport}
          onCancel={() => setPendingBackup(null)}
          isBusy={isImporting}
          isDestructive
        />
      )}
    </div>
  );
}
