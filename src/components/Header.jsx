import "./Header.css";
import profileImage from '../assets/profile-image.jpg';
import ProfileInfo from "./ProfileInfo";
import { ProfileInfoContext } from "../utils/contexts/ProfileInfoContext";
import GreetingText from "./GreetingText";

export default function Header() {
  return (
    <div className="header">
      <div className="header-image-div">
        <img className="header-image" src={profileImage} />
      </div>
      <GreetingText />
    </div>
  );
}