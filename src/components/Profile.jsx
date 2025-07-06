import "./Profile.css";
import profileImage from '../../public/profile-image.jpg';
import ProfileInfo from "./ProfileInfo";
import { ProfileInfoContext } from "../contexts/ProfileInfoContext";

export default function Profile() {
  return (
    <div className="profile">
      <div className="profile-image-div">
        <img className="profile-image" src={profileImage} />
      </div>
      <ProfileInfoContext.Provider value={{
        name: { 
          firstName: "Yanaphat", 
          lastName: "Chatphokhinkun" 
        },
        dateOfBirth: "18 October 2005",
        interests: [
          "Programming",
          "Sports",
          "Self-development"
        ],
        academic: {
          highschool: {
            name: "The Prince Royal's College",
            department: "Math-Sci",
          },
          university: {
            name: "Chulalongkorn University",
            faculty: "Engineering",
            department: "Computer Engineering",
          }
        }
      }}>
        <ProfileInfo />
      </ProfileInfoContext.Provider>
    </div>
  );
}