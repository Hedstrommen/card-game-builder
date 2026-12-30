import { Modal } from './Modal';

interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  isBusy?: boolean;
  isDestructive?: boolean;
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
  isBusy = false,
  isDestructive = false,
}: ConfirmDialogProps) {
  return (
    <Modal
      title={title}
      description={description}
      onClose={onCancel}
      size="small"
      footer={
        <>
          <button className="button button--secondary" onClick={onCancel} disabled={isBusy}>
            Cancel
          </button>
          <button
            className={`button ${isDestructive ? 'button--danger' : 'button--primary'}`}
            onClick={onConfirm}
            disabled={isBusy}
          >
            {isBusy ? 'Working…' : confirmLabel}
          </button>
        </>
      }
    >
      <p className="confirm-dialog__message">
        {isDestructive ? 'This action cannot be undone.' : 'You can review the result in your workspace.'}
      </p>
    </Modal>
  );
}
