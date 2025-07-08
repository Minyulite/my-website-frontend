import App from "../App";
import Achievements from "../components/Achievements";
import Overview from "../components/Overview";
import ProfileInfo from "../components/ProfileInfo";
import { ProfileInfoContext } from "./contexts/ProfileInfoContext";

export const routes = [
  {
    path: '/',
    element: <App />,
    children: [
      {
        path: '/',
        element: <Overview />
      },
      {
        path: '/profile',
        element: <ProfileInfoContext.Provider value={{
          name: { 
            firstName: "Yanaphat", 
            lastName: "Chatphokhinkun" 
          },
          dateOfBirth: "-- (19 years old)",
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
        </ProfileInfoContext.Provider>,
      },
      {
        path: '/achievements',
        element: <Achievements />,
      },
      {
        path: '/hobbies',
        element: <div></div>,
      },
      {
        path: '/secret',
        element: <div></div>,
      },
    ]
  }
];