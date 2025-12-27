#pragma once

#include <glad/glad.h>
#include <string>
#include <vector>

class CubeMap
{
public:
	CubeMap(std::vector<std::string> paths);
	~CubeMap();

	void Bind() const;
	void Unbind() const;

	const GLuint& GetID() const;

private:
	GLuint m_CubeMapID;
};
