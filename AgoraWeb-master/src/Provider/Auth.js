var _token = "";
var _isLoggedInStat = false;

const login = (token) => {
  _token = token;
  _isLoggedInStat = true;
  localStorage.removeItem("REACT_TOKEN_AUTH_AGORA");
  localStorage.setItem("REACT_TOKEN_AUTH_AGORA", token);
  return;
};
const logout = () => {
  localStorage.removeItem("REACT_TOKEN_AUTH_AGORA");
  _isLoggedInStat = false;
  _token = "";
};

const isLoggedIn = () => {
  if (_isLoggedInStat === false) {
    if (localStorage.getItem("REACT_TOKEN_AUTH_AGORA") != null) {
      _token = localStorage.getItem("REACT_TOKEN_AUTH_AGORA");
      _isLoggedInStat = true;
    }
  }
  return _isLoggedInStat;
};

const getToken = () => {
  return _token;
};

export { login, logout, isLoggedIn, getToken };
