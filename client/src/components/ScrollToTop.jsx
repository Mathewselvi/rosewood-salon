import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// Scrolls back to the top whenever the page (URL) changes.
// Without it, a page opened from the bottom of another page (for example after
// "Confirm booking" or a footer link) starts half-way down and hides its message.
const ScrollToTop = () => {
  const { pathname, search } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" }); // "instant": Bootstrap makes scrolling smooth
  }, [pathname, search]);

  return null; // this component shows nothing on the screen
};

export default ScrollToTop;
