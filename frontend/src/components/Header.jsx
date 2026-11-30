// header component
// frontend/src/components/Header.jsx

import {Link} from "react-router-dom"; // similar to <a href>

/* 
- Header.jsx main function export for importing in other files for component reusability
- declares Header() function for the header component
- note: component names start with a capital letter, so <Header/> is treated as a custom component rather than a plain HTML tag
*/ 
export default function Header() {
    /* 
    - returns the <header> element styled with the site-header class
    - applies the class styling that should render when <Header/> is used 
    - the site-header class is applied inside a header tag
    */
    return (
        <header className="site-header">
            {/* clicking web app name routes to home page */}
            <Link to="/home" className="site-name">Breeze</Link>

            {/* -- header nav elements -- */}
            <nav aria-label="Primary header navigation" className="site-nav">
                <Link to="/about" className="site-link">About</Link>
                <Link to="/login" className="site-link">Sign In</Link>
                <Link to="/register" className="site-link">Sign Up</Link>
            </nav>
        </header>
    );
}