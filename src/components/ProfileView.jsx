import React, { useState } from "react";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Briefcase,
  GraduationCap,
  Award,
  Edit,
  Camera,
  Save,
  X,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

const ProfileView = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [profileData, setProfileData] = useState({
    firstName: user?.firstName || "",
    lastName: user?.lastName || "",
    email: user?.email || "",
    phone: user?.phone || "",
    address: user?.address || "",
    bio: user?.bio || "",
    college: user?.college || "",
    branch: user?.branch || "",
    year: user?.year || "",
    company: user?.company || "",
    position: user?.position || "",
    graduationYear: user?.graduationYear || "",
  });

  if (!isOpen) return null;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setProfileData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSave = () => {
    // In real app, this would update the user profile via API
    console.log("Saving profile:", profileData);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setProfileData({
      firstName: user?.firstName || "",
      lastName: user?.lastName || "",
      email: user?.email || "",
      phone: user?.phone || "",
      address: user?.address || "",
      bio: user?.bio || "",
      college: user?.college || "",
      branch: user?.branch || "",
      year: user?.year || "",
      company: user?.company || "",
      position: user?.position || "",
      graduationYear: user?.graduationYear || "",
    });
    setIsEditing(false);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white/90 rounded-2xl shadow-2xl max-w-3xl w-full mx-4 max-h-[90vh] overflow-y-auto border border-gray-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white p-6 rounded-t-2xl shadow-md flex items-center justify-between">
          <h2 className="text-3xl font-extrabold tracking-wide">Profile</h2>
          <div className="flex items-center space-x-3">
            {!isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="backdrop-blur-md bg-white/20 hover:bg-white/30 p-2 rounded-xl transition-all duration-300 hover:scale-110 shadow-md"
              >
                <Edit className="h-5 w-5" />
              </button>
            )}
            <button
              onClick={onClose}
              className="backdrop-blur-md bg-white/20 hover:bg-white/30 p-2 rounded-xl transition-all duration-300 hover:scale-110 shadow-md"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Profile Content */}
        <div className="p-8">
          {/* Profile Picture */}
          <div className="flex items-center space-x-6 mb-10">
            <div className="relative group">
              <div className="w-28 h-28 bg-gradient-to-br from-indigo-400 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-2xl shadow-lg ring-4 ring-indigo-200 group-hover:scale-105 transition-transform duration-300">
                {user?.firstName?.[0]}
                {user?.lastName?.[0]}
              </div>
              {isEditing && (
                <button className="absolute bottom-0 right-0 bg-indigo-600 hover:bg-indigo-700 text-white p-2 rounded-full shadow-lg transition-colors">
                  <Camera className="h-4 w-4" />
                </button>
              )}
            </div>
            <div>
              <h3 className="text-2xl font-bold text-gray-900">
                {user?.firstName} {user?.lastName}
              </h3>
              <p className="text-gray-600 capitalize">{user?.userType}</p>
              <p className="text-sm text-gray-500">
                Member since{" "}
                {new Date(user?.registrationDate || Date.now()).getFullYear()}
              </p>
            </div>
          </div>

          {/* Info Sections */}
          <div className="space-y-8">
            {/* Basic Information */}
            <div className="bg-gray-50 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
              <h4 className="text-lg font-semibold text-gray-900 mb-4">
                Basic Information
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* First Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    First Name
                  </label>
                  {isEditing ? (
                    <input
                      type="text"
                      name="firstName"
                      value={profileData.firstName}
                      onChange={handleInputChange}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  ) : (
                    <div className="flex items-center text-gray-900">
                      <User className="h-4 w-4 mr-2 text-gray-500" />
                      {user?.firstName}
                    </div>
                  )}
                </div>
                {/* Last Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Last Name
                  </label>
                  {isEditing ? (
                    <input
                      type="text"
                      name="lastName"
                      value={profileData.lastName}
                      onChange={handleInputChange}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  ) : (
                    <div className="flex items-center text-gray-900">
                      <User className="h-4 w-4 mr-2 text-gray-500" />
                      {user?.lastName}
                    </div>
                  )}
                </div>
                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email
                  </label>
                  <div className="flex items-center text-gray-900">
                    <Mail className="h-4 w-4 mr-2 text-gray-500" />
                    {user?.email}
                  </div>
                </div>
                {/* Phone */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phone
                  </label>
                  {isEditing ? (
                    <input
                      type="tel"
                      name="phone"
                      value={profileData.phone}
                      onChange={handleInputChange}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="Enter phone number"
                    />
                  ) : (
                    <div className="flex items-center text-gray-900">
                      <Phone className="h-4 w-4 mr-2 text-gray-500" />
                      {user?.phone || "Not provided"}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Student / Alumni Sections */}
            {user?.userType === "student" && (
              <div className="bg-gray-50 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
                <h4 className="text-lg font-semibold text-gray-900 mb-4">
                  Academic Information
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="flex items-center text-gray-900">
                    <GraduationCap className="h-4 w-4 mr-2 text-gray-500" />
                    {user?.college}
                  </div>
                  <div className="flex items-center text-gray-900">
                    <Award className="h-4 w-4 mr-2 text-gray-500" />
                    {user?.branch}
                  </div>
                  <div className="flex items-center text-gray-900">
                    <Calendar className="h-4 w-4 mr-2 text-gray-500" />
                    {user?.year}
                  </div>
                </div>
              </div>
            )}

            {user?.userType === "alumni" && (
              <div className="bg-gray-50 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
                <h4 className="text-lg font-semibold text-gray-900 mb-4">
                  Professional Information
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="flex items-center text-gray-900">
                    <Briefcase className="h-4 w-4 mr-2 text-gray-500" />
                    {user?.company || "Not provided"}
                  </div>
                  <div className="flex items-center text-gray-900">
                    <Award className="h-4 w-4 mr-2 text-gray-500" />
                    {user?.position || "Not provided"}
                  </div>
                  <div className="flex items-center text-gray-900">
                    <Calendar className="h-4 w-4 mr-2 text-gray-500" />
                    {user?.graduationYear}
                  </div>
                </div>
              </div>
            )}

            {/* Bio */}
            <div className="bg-gray-50 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Bio
              </label>
              {isEditing ? (
                <textarea
                  name="bio"
                  value={profileData.bio}
                  onChange={handleInputChange}
                  rows="4"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Tell us about yourself..."
                />
              ) : (
                <p className="text-gray-900 bg-white rounded-lg p-4 shadow-sm">
                  {user?.bio || "No bio provided yet."}
                </p>
              )}
            </div>

            {/* Action Buttons */}
            {isEditing && (
              <div className="flex items-center space-x-4 pt-6 border-t border-gray-200">
                <button
                  onClick={handleSave}
                  className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold py-2 px-6 rounded-xl transition-all duration-300 flex items-center shadow-md hover:scale-105"
                >
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </button>
                <button
                  onClick={handleCancel}
                  className="border border-gray-300 text-gray-700 hover:bg-gray-100 font-semibold py-2 px-6 rounded-xl transition-colors duration-300"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileView;
