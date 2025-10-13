import { Link } from "react-router-dom"
import "./NavigationBar.css"
import { useState, useEffect } from "react";

export default function NavigationBar() {
  const pathname = document.location.pathname;
  const [current, setCurrent] = useState(
    pathname === "/"? "overview-link" : (
      pathname === "/profile"? "profile-link" : (
        pathname === "/achievements"? "achievements-link" : (
          pathname === "/hobbies"? "hobbies-link" : "secret-link"
        )
      )
    )
  );


  useEffect(() => {
    const link = document.querySelector('.' + current);
    // console.log(link);
    link.classList.add('clicked');

    return () => {
      link.classList.remove('clicked');
    }
  }, [current]);

  return (
    <nav className="navigation-bar">
      <Link className="link overview-link" to="/" onClick={() => {
        setCurrent("overview-link");
      }}>Overview</Link>
      <Link className="link profile-link" to="/profile" onClick={() => {
        setCurrent("profile-link");
      }}>Profile</Link>
      <Link className="link achievements-link" to="/achievements" onClick={() => {
        setCurrent("achievements-link");
      }}>Achievements & Activities</Link>
      <Link className="link hobbies-link" to="/hobbies" onClick={() => {
        setCurrent("hobbies-link");
      }}>Hobbies</Link>
      <Link className="link secret-link" to="/secret" onClick={() => {
        setCurrent("secret-link");
      }}>Secret</Link>
    </nav>
  )
}