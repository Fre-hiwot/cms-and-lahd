export default function Home() {
  return (
    <div style={{ padding: "50px" }}>
      <h1>CMS System</h1>

      <p>Welcome to your system</p>

      <a href="/auth/login">Login</a>
      <br />
      <a href="/auth/signup">Signup</a>
    </div>
  );
}