import { createContext } from "react";

export const ProfileInfoContext = createContext({
  name: { 
    firstName: "", 
    lastName: "" 
  },
  dateOfBirth: "",
  interests: [],
  academic: { 
    highschool: { department: "" }, 
    university: { faculty: "", department: "" }, 
  },
});