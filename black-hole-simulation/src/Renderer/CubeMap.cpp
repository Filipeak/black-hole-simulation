#include "CubeMap.h"
#include "GLLog.h"
#include <iostream>
#include <stb_image.h>

CubeMap::CubeMap(std::vector<std::string> paths)
{
	stbi_set_flip_vertically_on_load(0);

	OPENGL_CALL(glGenTextures(1, &m_CubeMapID));

	Bind();

	OPENGL_CALL(glTexParameteri(GL_TEXTURE_CUBE_MAP, GL_TEXTURE_MIN_FILTER, GL_LINEAR));
	OPENGL_CALL(glTexParameteri(GL_TEXTURE_CUBE_MAP, GL_TEXTURE_MAG_FILTER, GL_LINEAR));
	OPENGL_CALL(glTexParameteri(GL_TEXTURE_CUBE_MAP, GL_TEXTURE_WRAP_S, GL_CLAMP_TO_EDGE));
	OPENGL_CALL(glTexParameteri(GL_TEXTURE_CUBE_MAP, GL_TEXTURE_WRAP_T, GL_CLAMP_TO_EDGE));
	OPENGL_CALL(glTexParameteri(GL_TEXTURE_CUBE_MAP, GL_TEXTURE_WRAP_R, GL_CLAMP_TO_EDGE));

	for (size_t i = 0; i < 6; i++)
	{
		int w, h, nChans;
		unsigned char* buffer = stbi_load(paths[i].c_str(), &w, &h, &nChans, 0);

		if (buffer) 
		{
			OPENGL_CALL(glTexImage2D(GL_TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, GL_RGB, w, h, 0, GL_RGB, GL_UNSIGNED_BYTE, buffer));

			stbi_image_free(buffer);
		}
		else
		{
			std::cout << "ERROR: Failed to load cubemap image: " << paths[i] << std::endl;

			return;
		}
	}

	Unbind();
}

CubeMap::~CubeMap()
{
	OPENGL_CALL(glDeleteTextures(1, &m_CubeMapID));
}

void CubeMap::Bind() const
{
	OPENGL_CALL(glBindTexture(GL_TEXTURE_CUBE_MAP, m_CubeMapID));
}

void CubeMap::Unbind() const
{
	OPENGL_CALL(glBindTexture(GL_TEXTURE_CUBE_MAP, 0));
}

const GLuint& CubeMap::GetID() const
{
	return m_CubeMapID;
}