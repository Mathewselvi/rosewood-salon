import { useEffect, useState } from "react";

// Custom hook: waits until the user stops typing before updating the value
const useDebounce = (value, delay = 400) => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer); // cleanup on every keystroke
  }, [value, delay]);

  return debounced;
};

export default useDebounce;
