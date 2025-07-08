import { useContext } from "react";
import { ProfileInfoContext } from "../utils/contexts/ProfileInfoContext";
import "./ProfileInfo.css";

export default function ProfileInfo() {
  const profileInfo = useContext(ProfileInfoContext);
  // console.log(profileInfo);
  let prev = "";
  const clickHandling = (e) => {
    const showDiv = document.querySelector('.profile-info-click');
    if(prev) {
      prev.classList.remove('clicked');
    }
    showDiv.innerHTML = "";
    const clone = e.currentTarget.cloneNode(true);
    e.currentTarget.classList.add('clicked');
    prev = e.currentTarget;
    clone.classList.add('right-block');
    // clone.classList.add('opposite-text-color');
    document.querySelector('.profile-info-click').appendChild(clone);
  }
  return (
    <div className="profile-info-grid">
      <div className="profile-info">
        <div className="block" onClick={clickHandling}>
          <b>Name:</b> {`${profileInfo.name.firstName} ${profileInfo.name.lastName}`}
        </div>
        <div className="block" onClick={clickHandling}>
          <b>Birth Date:</b> {profileInfo.dateOfBirth}
        </div>
        <div className="block" onClick={clickHandling}>
          <b>Interests:</b> 
          <ul>
            {profileInfo.interests.map((activity, index) => (
              <li key={index}>{activity}</li>
            ))}
          </ul>
        </div>
        <div className="block" onClick={clickHandling}>
          <b>Academic:</b>
          <ul>
            <li>
              High School: 
              <ul>
                <li>
                  {profileInfo.academic.highschool.name}
                </li>
                <li>
                  Department: {profileInfo.academic.highschool.department}
                </li>
              </ul>
              <br />
            </li>
            <li>
              University:
              <ul>
                <li>
                  {profileInfo.academic.university.name}
                </li>
                <li>
                  Faculty: {profileInfo.academic.university.faculty}
                </li>
                <li>
                  Department: {profileInfo.academic.university.department}
                </li>
              </ul>
            </li>
          </ul>
        </div>
      </div>

      <div className="profile-info-click">
        
      </div>
    </div>
  );
}