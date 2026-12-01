const Loader = ({ text = "Loading..." }) => {
  return (
    <div className="text-center py-5">
      <div className="spinner-border loader-spin" role="status"></div>
      <p className="mt-2 text-body-secondary">{text}</p>
    </div>
  );
};

export default Loader;
