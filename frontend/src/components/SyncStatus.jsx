import React from 'react';
import { CheckCircle2, Clock } from 'lucide-react';

export const SyncStatus = ({ isPending = false, lastSavedTime = null }) => {
  return (
    <div className="flex items-center gap-1.5 text-[10px] font-sans text-[#70685e]">
      {isPending ? (
        <>
          <Clock className="w-3 h-3 text-[#d97706] animate-spin" />
          <span className="font-bold text-[#b45309] uppercase tracking-wider">Pending Sync</span>
        </>
      ) : (
        <>
          <CheckCircle2 className="w-3 h-3 text-[#16a34a]" />
          <span className="font-bold text-[#70685e] uppercase tracking-wider">
            Saved {lastSavedTime ? `• ${lastSavedTime}` : ''}
          </span>
        </>
      )}
    </div>
  );
};

export default SyncStatus;
