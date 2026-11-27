import { useContext } from 'react';
import { RealtimeContext } from '../realtime/RealtimeProvider';

export const useConnectionStatus = () => {
  const { connectionState, isConnected, reconnect } = useContext(RealtimeContext);
  return { connectionState, isConnected, reconnect };
};
