import React from 'react';
import { useNavigate } from 'react-router-dom';
import TaskForm from './TaskForm';

const TaskCreate = () => {
  const navigate = useNavigate();

  const handleSuccess = () => {
    navigate('/tasks');
  };

  const handleCancel = () => {
    navigate('/tasks');
  };

  return (
    <div className="max-w-2xl mx-auto py-8">
      <TaskForm 
        onSuccess={handleSuccess}
        onCancel={handleCancel}
      />
    </div>
  );
};

export default TaskCreate;