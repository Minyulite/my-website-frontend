import "./Header.css";
import profileImage from '/assets/profile-image2.jpg';
import ProfileInfo from "./ProfileInfo";
import { ProfileInfoContext } from "../utils/contexts/ProfileInfoContext";
import GreetingText from "./GreetingText";
import ImageModals from "./modals/ImageModals";
import { useState } from "react"

export default function Header() {
  const [isModal, setModal] = useState(false);

  // console.log(profileImage);

  return (
    <>
      <div className="header">
        <div className="header-image-div">
          <img className="header-image" src={profileImage} onClick={() => {
            setModal(true);
          }} />
        </div>
        <GreetingText />
        <div className="philosophy">
          ใจเหนือกายจึงไร้ทุกข์ ใจเหนือสุขจึงรู้ใจ ใจเหนือใจจึงไร้ปัญหา <br />ใจไร้ใจจึงเข้าถึงซึ่งปัญญา ใจปล่อยใจจึงไร้ตัวตน <br /> - คนปล่อยใจ
        </div>
      </div>
      {
        isModal && (<ImageModals image={profileImage} setModal={setModal} />)
      }
    </>
  );
}