// header component
// frontend/src/components/Header.jsx

import {Link, useNavigate} from "react-router-dom"; // Link is similar to <a href>

/* 
- Header.jsx main function export for importing in other files for component reusability
- declares Header() function for the header component
- note: component names start with a capital letter, so <Header/> is treated as a custom component rather than a plain HTML tag
*/ 
export default function Header({user, checkingAuth, onLogout}) {
    const navigate = useNavigate();

    // log out session and send user back to login screen
    async function  handleLogoutClick() {
        if (onLogout) {
            await onLogout();
        }
        navigate("/login", {replace: true});
    }

    /* 
    - returns the <header> element styled with the site-header class
    - applies the class styling that should render when <Header/> is used 
    - the site-header class is applied inside a header tag
    */
    return (
        <header className="site-header">
            {/* clicking web app name routes to home page when logged out; static when logged in */}
            {user ? (
                <span className="site-name">Breeze</span>
            ) : (
                <Link to="/home" className="site-name-link">Breeze</Link>
            )}

            {/* -- header nav elements -- */}
            <nav aria-label="Primary navigation" className="site-nav">
                {checkingAuth ? (
                    <span className="nav-status">...</span>
                ) : user ? (
                    <>
                        <Link to="/feed" className="site-link">
                            Feed
                        </Link>
						<Link to="/profile" className="site-link">
							Profile
						</Link>
                        {/* divider to separate logout button from rest of navigation items */}
                        <span aria-hidden="true" className="nav-divider"/>
                        <button type="button" onClick={handleLogoutClick} className="site-link">
                            Logout
                        </button>
                    </>
                ) : (
                    <>
                        <Link to="/login" className="site-link">
                            Sign In
                        </Link>
                        <Link to="/register" className="site-link">
                            Sign Up
                        </Link>
                        <Link to="/about" className="site-link">
                            About
                        </Link>
                    </>
                )}
            </nav>
        </header>
    );
}