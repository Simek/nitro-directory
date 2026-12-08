import { useEffect, useState } from 'react';

type PointerType = 'coarse' | 'fine' | 'none';

export function usePointer(): PointerType {
  const [pointer, setPointer] = useState<PointerType>('none');

  useEffect(() => {
    const coarse = window.matchMedia('(pointer: coarse)');
    const fine = window.matchMedia('(pointer: fine)');

    function update() {
      setPointer(coarse.matches ? 'coarse' : fine.matches ? 'fine' : 'none');
    }

    update();

    coarse.addEventListener('change', update);
    fine.addEventListener('change', update);

    return () => {
      coarse.removeEventListener('change', update);
      fine.removeEventListener('change', update);
    };
  }, []);

  return pointer;
}
