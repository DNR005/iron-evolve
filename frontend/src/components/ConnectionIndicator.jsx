import React from 'react';
import { useConnectionStatus } from '../hooks/useConnectionStatus';
import { RefreshCw, Wifi, WifiOff } from 'lucide-react';

export const ConnectionIndicator = () => {
  const { connectionState, isConnected, reconnect } = useConnectionStatus();

  const getStatusBadge = () => {
    switch (connectionState) {
      case 'LIVE':
        return (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f5f0e6] border border-[#e6dfd3] shadow-2xs font-sans">
            <span className="w-2 h-2 rounded-full bg-[#16a34a] animate-pulse" />
            <span className="text-[10px] font-black tracking-wider text-[#171513] uppercase">
              Live
            </span>
          </div>
        );
      case 'RECONNECTING':
        return (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#fffbeb] border border-[#fde68a] font-sans">
            <span className="w-2 h-2 rounded-full bg-[#d97706] animate-ping" />
            <span className="text-[10px] font-bold text-[#b45309] uppercase">
              Reconnecting...
            </span>
          </div>
        );
      case 'SYNCING':
        return (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f5f0e6] border border-[#e6dfd3] font-sans">
            <RefreshCw className="w-3 h-3 text-[#c29d59] animate-spin" />
            <span className="text-[10px] font-bold text-[#70685e] uppercase">
              Syncing
            </span>
          </div>
        );
      case 'OFFLINE':
      default:
        return (
          <button
            type="button"
            onClick={reconnect}
            title="Click to reconnect WebSocket"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#fbfaf8] border border-[#e6dfd3] hover:border-[#171513] text-[#70685e] hover:text-[#171513] cursor-pointer transition-colors font-sans"
          >
            <WifiOff className="w-3 h-3 text-[#70685e]" />
            <span className="text-[10px] font-bold uppercase">
              Offline (Retry)
            </span>
          </button>
        );
    }
  };

  return getStatusBadge();
};

export default ConnectionIndicator;
