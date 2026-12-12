export default function MemberPresence({ userId, online }) {
  const known = Array.isArray(online);
  const connected = known && online.includes(String(userId));

  const color = !known
    ? '#d97706'
    : connected
      ? '#16a34a'
      : '#94a3b8';

  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      color,
      fontSize: 12,
      fontWeight: 600
    }}>
      <span style={{
        width: 8,
        height: 8,
        borderRadius: '50%',
        background: color
      }}/>
      {!known ? 'Unavailable' : connected ? 'Online' : 'Offline'}
    </span>
  );
}
