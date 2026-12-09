import { useEffect, useReducer, useState } from 'react';
import { appReducer, initializeApp } from '../app/state';
import { saveData } from '../lib/storage';

export function usePersistentApp() {
  const [initial] = useState(initializeApp);
  const [state, dispatch] = useReducer(appReducer, initial.data);
  const [storageWarning, setStorageWarning] = useState(initial.warning);

  useEffect(() => {
    if (!saveData(state)) {
      setStorageWarning(
        (current) =>
          current ??
          'Progress cannot be saved in this browser. You can keep playing, but a refresh may lose your current game.',
      );
    }
  }, [state]);

  return { state, dispatch, storageWarning };
}
