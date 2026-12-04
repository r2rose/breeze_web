import { Link } from "react-router-dom";

// static landing page for signed-out visitors using theme.css tokens
export default function Landing() {
	return (
		<section className="max-w-6xl mx-auto px-6 py-10 flex flex-col gap-8">
			{/* main hero card introducing personal diary pages */}
			<div className="p-8 rounded-(--radius-card) bg-card-bg text-text-primary flex flex-col gap-4 shadow-sm">
				<span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
					BREEZE
				</span>
				<h1 className="text-3xl font-semibold text-text-primary m-0">
					Personal diary pages, arranged your way.
				</h1>
				<p className="text-base text-text-secondary max-w-2xl m-0 leading-relaxed">
					Create diary pages, arrange text notes, frames, images, color
					palettes, sticker grids, links, and a profile card on an interactive
					canvas, and explore diary pages in the feed.
				</p>

				{/* primary and secondary navigation actions */}
				<div className="flex flex-wrap items-center gap-3 pt-2">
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
						to="/about"
						className="px-5 py-2.5 rounded-(--radius-button) bg-teal-accent text-text-primary font-semibold hover:bg-primary transition-colors duration-200 no-underline"
					>
						About Breeze
					</Link>
				</div>
			</div>

			{/* three simple feature cards matching the current mvp scope */}
			<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
				<div className="p-6 rounded-(--radius-card) bg-teal-accent text-text-primary flex flex-col gap-2">
					<h2 className="text-lg font-semibold m-0">Diary Pages</h2>
					<p className="text-sm text-text-secondary m-0 leading-relaxed">
						Create new diary pages and switch between pages on your profile
						canvas.
					</p>
				</div>

				<div className="p-6 rounded-(--radius-card) bg-teal-accent text-text-primary flex flex-col gap-2">
					<h2 className="text-lg font-semibold m-0">Interactive Blocks</h2>
					<p className="text-sm text-text-secondary m-0 leading-relaxed">
						Customize text notes, polaroid/classic frames, images, color
						palettes, sticker grids, links, and profile cards.
					</p>
				</div>

				<div className="p-6 rounded-(--radius-card) bg-teal-accent text-text-primary flex flex-col gap-2">
					<h2 className="text-lg font-semibold m-0">Feed &amp; Search</h2>
					<p className="text-sm text-text-secondary m-0 leading-relaxed">
						Browse and search diary pages and creators from the feed.
					</p>
				</div>
			</div>
		</section>
	);
}