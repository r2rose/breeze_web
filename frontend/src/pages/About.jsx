import { Link } from "react-router-dom";

// static about page explaining Breeze's stack, styling, database, and crud scope
export default function About() {
	return (
		<section className="max-w-5xl mx-auto px-6 py-10 flex flex-col gap-6">
			{/* top overview card */}
			<div className="p-8 rounded-(--radius-card) bg-card-bg text-text-primary flex flex-col gap-3 shadow-sm">
				<h1 className="text-3xl font-semibold text-text-primary m-0">
					About Breeze
				</h1>
				<p className="text-base text-text-secondary m-0 leading-relaxed">
					A web application built with a database, CSS, and JavaScript for
					creating and exploring personal diary pages.
				</p>
			</div>

			{/* project overview & requirements summary */}
			<div className="p-6 rounded-(--radius-card) bg-teal-accent text-text-primary flex flex-col gap-2">
				<h2 className="text-xl font-semibold m-0">Project Overview</h2>
				<p className="text-sm text-text-secondary m-0 leading-relaxed">
					Breeze is a web application where signed-in users can create, read,
					update, and delete diary pages and canvas blocks, while diary pages can
					also be browsed in the feed. Protected routes stay gated before login,
					and authenticated sessions remain active until logout or browser close.
				</p>
			</div>

			{/* two-column stack & architecture breakdown */}
			<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
				<div className="p-6 rounded-(--radius-card) bg-card-bg/70 text-text-primary flex flex-col gap-2">
					<h2 className="text-lg font-semibold m-0">Frontend &amp; Styling</h2>
					<ul className="m-0 pl-5 text-sm text-text-secondary flex flex-col gap-1.5">
						<li>Built with React, Vite, React Router, and JavaScript</li>
						<li>Styled with CSS (Tailwind CSS theme tokens and utility classes)</li>
						<li>Interactive canvas board with movable and resizable blocks</li>
						<li>Displays the logged-in user&apos;s name and handle once signed in</li>
					</ul>
				</div>

				<div className="p-6 rounded-(--radius-card) bg-card-bg/70 text-text-primary flex flex-col gap-2">
					<h2 className="text-lg font-semibold m-0">
						Backend, Auth &amp; Database
					</h2>
					<ul className="m-0 pl-5 text-sm text-text-secondary flex flex-col gap-1.5">
						<li>Node.js and Express with route, service, and DAO layers</li>
						<li>Database persistence for users, diary pages, and components</li>
						<li>Session authentication that stays active until logout or browser close</li>
						<li>Supports full Create, Read, Update, and Delete (CRUD) for logged-in users</li>
					</ul>
				</div>
			</div>

			{/* footer action links on about page */}
			<div className="flex flex-wrap items-center gap-3">
				<Link
					to="/register"
					className="px-5 py-2.5 rounded-(--radius-button) bg-light-sand-accent text-text-primary font-semibold hover:bg-sand-accent hover:text-canvas transition-colors duration-200 no-underline"
				>
					Create Account
				</Link>
				<Link
					to="/login"
					className="px-5 py-2.5 rounded-(--radius-button) bg-canvas text-text-primary font-semibold border border-text-primary/20 hover:bg-teal-accent transition-colors duration-200 no-underline"
				>
					Log In
				</Link>
				<Link
					to="/"
					className="px-5 py-2.5 rounded-(--radius-button) bg-teal-accent text-text-primary font-semibold hover:bg-primary transition-colors duration-200 no-underline"
				>
					Back to Landing
				</Link>
			</div>
		</section>
	);
}