import { useContext } from "react";
import { ProfileInfoContext } from "../contexts/ProfileInfoContext";

export default function ProfileInfo() {
  const profileInfo = useContext(ProfileInfoContext);
  console.log(profileInfo);

  return (
    <div className="profile-info">
      <div>
        Name: {`${profileInfo.name.firstName} ${profileInfo.name.lastName}`}
      </div>
      <div>
        Birth Date: {profileInfo.dateOfBirth}
      </div>
      <div>
        Interests: 
        <ul>
          {profileInfo.interests.map(activity => (
            <li>{activity}</li>
          ))}
        </ul>
      </div>
      <div>
        Academic:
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
  );
}