import React from 'react'
import { useNavigate } from 'react-router-dom'
import CategorySelection from './CategorySelection'

export default function TrainingCategorySelection() {
  const navigate = useNavigate()
  return <CategorySelection onSelect={category => navigate(`/training/${category}`)} />
}
