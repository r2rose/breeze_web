// footer component
// frontend/src/components/Footer.jsx

import githubCat from "../assets/github_cat.svg"

export default function Footer() {
    return (
        <footer className="site-footer">
            <a
                href="https://github.com/r2rose"
                target="_blank"
                /* security tags */
                rel="noopener noreferrer"
                aria-label="r2rose on GitHub"
            >
                <img src={githubCat} alt="GitHub logo" className="footer-icon"/>
            </a>
            <p>r2rose</p>
        </footer>
    );
}