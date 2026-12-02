// profile page
// frontend/src/pages/Profile.jsx

// render profile view for authenticated user
export default function Profile({user}) {
    return (
        // wrap profile view in a dedicated section for layout and grid styling
        <section className="profile-page">
            {/* &apos is an apostrophe */}
            <h1>{user?.username || user?.name}&apos;s Profile</h1>
        </section>
    );
}