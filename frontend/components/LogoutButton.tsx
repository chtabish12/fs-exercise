'use client';

interface Props {
  onLogout: () => void;
}

export const LogoutButton = ({ onLogout }: Props): JSX.Element => (
  <button
    data-testid="logout-button"
    type="button"
    onClick={onLogout}
    style={{
      padding: '.5rem 1rem',
      background: '#1f2937',
      color: '#fff',
      border: 0,
      borderRadius: 6,
      cursor: 'pointer',
    }}
  >
    Logout
  </button>
);
