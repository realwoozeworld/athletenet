import React from 'react';

const Registration = () => {
  return (
    <div className="registration">
      <h2>Create Account</h2>
      <form>
        <p>First Name</p>
        <input type="text" placeholder="Enter your First Name" />
        <p>Last Name</p>
        <input type="text" placeholder="Enter your Last Name"  />
        <p>Birthday Date</p>
        <input type="date" />
        <p>Email or Mobile Number</p>
        <input type="text" placeholder="Mobile number or email" />
        <p>Password</p>
        <input type="password" placeholder="Enter your Password" />
        <p>Repeat Password</p>
        <input type="password" placeholder="Repeat your Password"/>
        <button type="submit">Sign Up</button>
      </form>
    </div>
  );
};

export default Registration;
